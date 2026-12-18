// ISOLATED-world bridge: page hook (MAIN world) -> background. Registered alongside hook.js.
(() => {
  const g = globalThis as unknown as { __remoraRelay?: boolean };
  if (g.__remoraRelay) return;
  g.__remoraRelay = true;
  window.addEventListener("message", (ev) => {
    if (ev.source !== window) return;
    const d = ev.data as { __remora?: string; entry?: unknown } | null;
    if (!d || d.__remora !== "net" || !d.entry) return;
    void chrome.runtime.sendMessage({ type: "remora:netbody", entry: d.entry }).catch(() => undefined);
  });
})();
