// Runs in the page's MAIN world (registered only while a body capture is active).
// Records fetch/XHR request+response bodies and hands them to relay.ts via postMessage.
(() => {
  const W = window as unknown as { __remoraHook?: boolean };
  if (W.__remoraHook) return;
  W.__remoraHook = true;

  const MAX = 100_000;
  const textual = /json|text|xml|javascript|html|x-www-form-urlencoded|graphql/i;

  const clip = (s: string): string => (s.length > MAX ? `${s.slice(0, MAX)}…[truncated ${s.length - MAX} chars]` : s);
  const post = (entry: Record<string, unknown>): void => {
    try {
      window.postMessage({ __remora: "net", entry }, "*");
    } catch {
      // detached window / structured-clone failure: drop the entry
    }
  };

  const describeBody = (body: unknown): string | undefined => {
    if (body == null) return undefined;
    if (typeof body === "string") return clip(body);
    if (body instanceof URLSearchParams) return clip(body.toString());
    if (body instanceof FormData) {
      const parts: string[] = [];
      body.forEach((v, k) => parts.push(`${k}=${typeof v === "string" ? v : `[file ${v.name}]`}`));
      return clip(parts.join("&"));
    }
    if (body instanceof Blob) return `[blob ${body.size} bytes ${body.type}]`;
    if (body instanceof ArrayBuffer || ArrayBuffer.isView(body)) return `[binary ${(body as ArrayBuffer).byteLength} bytes]`;
    return `[${Object.prototype.toString.call(body)}]`;
  };

  const headersToObject = (h: HeadersInit | undefined | null): Record<string, string> => {
    const out: Record<string, string> = {};
    if (!h) return out;
    new Headers(h).forEach((v, k) => (out[k] = v));
    return out;
  };

  const origFetch = window.fetch;
  window.fetch = function (this: unknown, input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
    const started = Date.now();
    const isReq = typeof Request !== "undefined" && input instanceof Request;
    const url = isReq ? (input as Request).url : String(input);
    const method = (init?.method ?? (isReq ? (input as Request).method : "GET")).toUpperCase();
    const requestHeaders = headersToObject(init?.headers ?? (isReq ? (input as Request).headers : undefined));
    let requestBody = describeBody(init?.body);
    let reqBodyPending: Promise<void> = Promise.resolve();
    if (requestBody === undefined && isReq && method !== "GET" && method !== "HEAD") {
      reqBodyPending = (input as Request)
        .clone()
        .text()
        .then((t) => {
          requestBody = clip(t);
        })
        .catch(() => undefined);
    }
    const p = origFetch.call(this, input as RequestInfo, init);
    p.then(
      async (res) => {
        let responseBody: string | undefined;
        try {
          const ct = res.headers.get("content-type") ?? "";
          responseBody = textual.test(ct) || ct === "" ? clip(await res.clone().text()) : `[${ct} body not captured]`;
        } catch {
          responseBody = "[unreadable]";
        }
        await reqBodyPending;
        post({
          via: "fetch",
          method,
          url,
          requestHeaders,
          requestBody,
          status: res.status,
          responseHeaders: headersToObject(res.headers),
          responseBody,
          startedAt: started,
          durationMs: Date.now() - started,
        });
      },
      async (err) => {
        await reqBodyPending;
        post({ via: "fetch", method, url, requestHeaders, requestBody, error: String(err), startedAt: started, durationMs: Date.now() - started });
      },
    );
    return p;
  };

  interface Tracked {
    method: string;
    url: string;
    headers: Record<string, string>;
  }
  const meta = new WeakMap<XMLHttpRequest, Tracked>();
  const xhrProto = XMLHttpRequest.prototype;
  const origOpen = xhrProto.open;
  const origSetHeader = xhrProto.setRequestHeader;
  const origSend = xhrProto.send;

  xhrProto.open = function (this: XMLHttpRequest, method: string, url: string | URL, ...rest: unknown[]) {
    meta.set(this, { method: String(method).toUpperCase(), url: String(url), headers: {} });
    return (origOpen as (...a: unknown[]) => void).call(this, method, url, ...rest);
  } as typeof xhrProto.open;

  xhrProto.setRequestHeader = function (this: XMLHttpRequest, name: string, value: string) {
    const m = meta.get(this);
    if (m) m.headers[name.toLowerCase()] = m.headers[name.toLowerCase()] ? `${m.headers[name.toLowerCase()]}, ${value}` : value;
    return origSetHeader.call(this, name, value);
  };

  xhrProto.send = function (this: XMLHttpRequest, body?: Document | XMLHttpRequestBodyInit | null) {
    const m = meta.get(this);
    if (m) {
      const started = Date.now();
      const requestBody = describeBody(body);
      this.addEventListener("loadend", () => {
        const responseHeaders: Record<string, string> = {};
        for (const line of (this.getAllResponseHeaders() || "").trim().split(/\r?\n/)) {
          const i = line.indexOf(":");
          if (i > 0) responseHeaders[line.slice(0, i).trim().toLowerCase()] = line.slice(i + 1).trim();
        }
        let responseBody: string | undefined;
        try {
          if (this.responseType === "" || this.responseType === "text") responseBody = clip(this.responseText);
          else if (this.responseType === "json") responseBody = clip(JSON.stringify(this.response));
          else responseBody = `[${this.responseType} body not captured]`;
        } catch {
          responseBody = "[unreadable]";
        }
        post({
          via: "xhr",
          method: m.method,
          url: m.url,
          requestHeaders: m.headers,
          requestBody,
          status: this.status,
          responseHeaders,
          responseBody,
          startedAt: started,
          durationMs: Date.now() - started,
        });
      });
    }
    return origSend.call(this, body);
  };
})();
