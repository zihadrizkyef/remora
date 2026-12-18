/**
 * Remora popup logic: connection state, MCP setup, gates, per-site
 * kill-switch, and the agent activity audit log.
 * Visual system follows design/Remora Popup.html (Operate surface).
 */

import { DEFAULT_SETTINGS, loadSettings, saveSettings, originOf } from "./shared.js";

const $ = <T extends HTMLElement = HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`missing #${id}`);
  return el as T;
};

interface LogEntry {
  ts: number;
  action: string;
  detail: string;
}

interface DiagEntry {
  ts: number;
  worker: string;
  event: string;
  detail?: Record<string, unknown>;
}

interface DiagMeta {
  worker: string;
  extensionId: string;
  version: string;
  incognito: boolean;
  startedAt: number;
}

interface DiagPayload {
  meta: DiagMeta | null;
  entries: DiagEntry[];
  status?: ConnStatus;
}

let toastTimer: ReturnType<typeof setTimeout> | null = null;
function toast(msg: string): void {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 1800);
}

async function copyText(text: string, okMsg: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    toast(okMsg);
  } catch {
    // Fallback for clipboard-denied contexts.
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      toast(okMsg);
    } catch {
      toast("Gagal menyalin");
    }
    ta.remove();
  }
}

/**
 * The repo path differs per machine, so the server announces its own entry
 * (`hubEntry`); without a live server we can only emit a placeholder.
 */
const ENTRY_PLACEHOLDER = "<PATH-TO-REPO>/packages/mcp-server/dist/index.js";

function mcpConfig(port: number, entry: string | null): string {
  return JSON.stringify(
    {
      mcpServers: {
        remora: {
          command: "node",
          args: [entry ?? ENTRY_PLACEHOLDER],
          ...(port === DEFAULT_SETTINGS.port ? {} : { env: { REMORA_PORT: String(port) } }),
        },
      },
    },
    null,
    2,
  );
}

type ConnState = "connected" | "disconnected" | "connecting";

interface ConnStatus {
  phase: "connecting" | "connected" | "retrying";
  connected: boolean;
  port: number;
  attempt: number;
  lastError: { code: string; message: string; at: number } | null;
  nextRetryAt: number | null;
  latencyMs?: number;
  hubEntry?: string | null;
}

function setState(state: ConnState, label: string): void {
  $("popup").dataset.state = state;
  $("conn-label").textContent = label;
}

let reconnecting = false;

async function fetchStatus(): Promise<ConnStatus | null> {
  return (await chrome.runtime.sendMessage({ type: "remora:status" }).catch(() => null)) as ConnStatus | null;
}

function renderStatus(status: ConnStatus | null, port: number): void {
  $("ws-addr").textContent = `127.0.0.1:${port}`;
  $("ws-lat").textContent = status?.connected && status.latencyMs !== undefined ? `${status.latencyMs} ms` : "—";
  if (!status) {
    setState("disconnected", "Terputus");
    $("banner-msg").textContent = "Service worker Remora tidak merespons. Muat ulang extension di chrome://extensions.";
    $("banner-sub").textContent = "";
    return;
  }
  if (status.connected) {
    setState("connected", "Terhubung");
    return;
  }
  const busy = reconnecting || status.phase === "connecting";
  setState(busy ? "connecting" : "disconnected", busy ? "Menghubungkan…" : "Terputus");
  $("banner-msg").textContent = status.lastError?.message ?? "Menghubungkan ke MCP server…";
  const sub: string[] = [];
  if (status.nextRetryAt && !busy) {
    sub.push(`Coba otomatis dalam ${Math.max(0, Math.ceil((status.nextRetryAt - Date.now()) / 1000))} dtk`);
  }
  if (status.attempt > 1) sub.push(`percobaan ke-${status.attempt}`);
  $("banner-sub").textContent = sub.join(" · ");
}

async function refreshConnection(): Promise<void> {
  const s = await loadSettings();
  renderStatus(await fetchStatus(), s.port);
}

async function reconnect(): Promise<void> {
  if (reconnecting) return;
  reconnecting = true;
  const btn = $("btn-reconnect") as HTMLButtonElement;
  btn.disabled = true;
  btn.textContent = "Menghubungkan…";
  await refreshConnection();
  const status = (await chrome.runtime
    .sendMessage({ type: "remora:reconnect" })
    .catch(() => null)) as ConnStatus | null;
  reconnecting = false;
  btn.disabled = false;
  btn.textContent = "Reconnect";
  const s = await loadSettings();
  renderStatus(status, s.port);
  if (status?.connected) toast("Terhubung ✓");
  else toast("Gagal terhubung — lihat pesan di atas");
}

function renderToggles(js: boolean, net: boolean, body: boolean): void {
  ($("tgl-body") as HTMLInputElement).checked = body;
  const tagBody = $("tag-body");
  tagBody.textContent = body ? "ON" : "OFF";
  tagBody.className = `pill-tag ${body ? "on" : "off"}`;
  ($("tgl-js") as HTMLInputElement).checked = js;
  ($("tgl-net") as HTMLInputElement).checked = net;
  const tagJs = $("tag-js");
  tagJs.textContent = js ? "ON" : "OFF";
  tagJs.className = `pill-tag ${js ? "on" : "off"}`;
  const tagNet = $("tag-net");
  tagNet.textContent = net ? "ON" : "OFF";
  tagNet.className = `pill-tag ${net ? "on" : "off"}`;
}

async function renderSites(blocked: string[]): Promise<void> {
  const list = $("site-list");
  list.innerHTML = "";
  const [active] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  const activeOrigin = originOf(active?.url);
  if (activeOrigin) {
    const row = document.createElement("div");
    row.className = "site-row";
    const isBlocked = blocked.includes(activeOrigin);
    row.innerHTML =
      `<span class="host"></span><span class="you">tab aktif</span>` +
      `<span class="pill-tag ${isBlocked ? "blocked" : "on"}">${isBlocked ? "Diblokir" : "Diizinkan"}</span>`;
    row.querySelector(".host")!.textContent = activeOrigin;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `btn btn-sm ${isBlocked ? "btn-ghost" : "btn-danger-ghost"}`;
    btn.textContent = isBlocked ? "Buka" : "Blokir";
    btn.addEventListener("click", async () => {
      const s = await loadSettings();
      const next = isBlocked
        ? s.blockedSites.filter((b) => b !== activeOrigin)
        : [...s.blockedSites, activeOrigin];
      await saveSettings({ blockedSites: next });
      toast(isBlocked ? "Situs dibuka" : "Situs diblokir — agent dihentikan");
      void renderSites(next);
    });
    row.appendChild(btn);
    list.appendChild(row);
  }
  const others = blocked.filter((b) => b !== activeOrigin);
  for (const origin of others) {
    const row = document.createElement("div");
    row.className = "site-row";
    row.innerHTML = `<span class="host"></span><span class="pill-tag blocked">Diblokir</span>`;
    row.querySelector(".host")!.textContent = origin;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn btn-ghost btn-sm";
    btn.textContent = "Buka";
    btn.addEventListener("click", async () => {
      const s = await loadSettings();
      const next = s.blockedSites.filter((b) => b !== origin);
      await saveSettings({ blockedSites: next });
      toast("Situs dibuka");
      void renderSites(next);
    });
    row.appendChild(btn);
    list.appendChild(row);
  }
  if (!activeOrigin && others.length === 0) {
    list.innerHTML = `<div class="site-empty">Tidak ada situs diblokir.</div>`;
  }
}

function fmtTime(ts: number): string {
  const d = new Date(ts);
  return [d.getHours(), d.getMinutes(), d.getSeconds()]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}

async function renderLog(): Promise<void> {
  const stored = await chrome.storage.local.get({ activityLog: [] });
  const entries = (stored.activityLog as LogEntry[]).slice(-8).reverse();
  const body = $("log-body");
  body.innerHTML = "";
  $("log").classList.toggle("is-empty", entries.length === 0);
  for (const e of entries) {
    const tr = document.createElement("tr");
    const t = document.createElement("td");
    t.className = "t";
    t.textContent = fmtTime(e.ts);
    const a = document.createElement("td");
    a.className = "a";
    a.textContent = e.action;
    const g = document.createElement("td");
    g.className = "g";
    g.textContent = e.detail;
    g.title = e.detail;
    tr.append(t, a, g);
    body.appendChild(tr);
  }
}

async function readDiag(limit = 300): Promise<DiagPayload | null> {
  return (await chrome.runtime
    .sendMessage({ type: "remora:diag", limit })
    .catch(() => null)) as DiagPayload | null;
}

function detailText(detail: Record<string, unknown> | undefined): string {
  if (!detail) return "";
  try {
    return JSON.stringify(detail);
  } catch {
    return String(detail);
  }
}

async function renderDiag(): Promise<void> {
  const payload = await readDiag(300);
  const entries = payload?.entries ?? [];
  const body = $("diag-body");
  body.innerHTML = "";
  $("diag").classList.toggle("is-empty", entries.length === 0);
  for (const e of entries.slice(-12).reverse()) {
    const tr = document.createElement("tr");
    const t = document.createElement("td");
    t.className = "t";
    t.textContent = fmtTime(e.ts);
    const a = document.createElement("td");
    a.className = "a";
    a.textContent = e.event;
    const g = document.createElement("td");
    g.className = "g";
    const text = detailText(e.detail);
    g.textContent = text.length > 80 ? `${text.slice(0, 79)}…` : text;
    g.title = `${e.worker} · ${text}`;
    tr.append(t, a, g);
    body.appendChild(tr);
  }
}

function diagText(payload: DiagPayload | null): string {
  const meta = payload?.meta;
  const status = payload?.status;
  const header = [
    `Remora diagnostic · v${meta?.version ?? chrome.runtime.getManifest().version}`,
    `worker=${meta?.worker ?? "?"} incognito=${meta?.incognito ?? "?"} extension=${meta?.extensionId ?? "?"}`,
    status
      ? `status=${status.phase} connected=${status.connected} attempt=${status.attempt} ` +
        `lastError=${status.lastError ? `${status.lastError.code}: ${status.lastError.message}` : "none"}`
      : "status=unknown",
  ];
  const lines = (payload?.entries ?? []).map((e) => {
    const d = detailText(e.detail);
    const ts = new Date(e.ts).toISOString();
    return `${ts} ${e.worker} ${e.event}${d ? ` ${d}` : ""}`;
  });
  return [...header, ...lines].join("\n");
}

async function init(): Promise<void> {
  $("version").textContent = `v${chrome.runtime.getManifest().version}`;
  const s = await loadSettings();
  renderToggles(s.jsEvalEnabled, s.netCaptureEnabled, s.netBodiesEnabled);
  await refreshConnection();
  await renderSites(s.blockedSites);
  await renderLog();
  await renderDiag();

  // The worker reconnects in the background, so a one-shot read can show a
  // stale "Terputus" for as long as the popup stays open.
  let ticks = 0;
  const poll = setInterval(() => {
    if (!reconnecting) void refreshConnection();
    if (++ticks % 3 === 0) void renderDiag();
  }, 1000);
  window.addEventListener("unload", () => clearInterval(poll));

  $("btn-reconnect").addEventListener("click", () => void reconnect());
  $("btn-copy-config").addEventListener("click", async () => {
    const cur = await loadSettings();
    const entry = (await fetchStatus())?.hubEntry ?? null;
    void copyText(
      mcpConfig(cur.port, entry),
      entry
        ? "Config MCP disalin"
        : "Config disalin — ganti <PATH-TO-REPO>, atau jalankan npm run setup:mcp",
    );
  });
  $("tgl-js").addEventListener("change", async (ev) => {
    const on = (ev.target as HTMLInputElement).checked;
    await saveSettings({ jsEvalEnabled: on });
    const cur = await loadSettings();
    renderToggles(cur.jsEvalEnabled, cur.netCaptureEnabled, cur.netBodiesEnabled);
    toast(`JS eval ${on ? "diaktifkan" : "dimatikan"}`);
  });
  $("tgl-net").addEventListener("change", async (ev) => {
    const on = (ev.target as HTMLInputElement).checked;
    await saveSettings({ netCaptureEnabled: on });
    const cur = await loadSettings();
    renderToggles(cur.jsEvalEnabled, cur.netCaptureEnabled, cur.netBodiesEnabled);
    toast(`Network capture ${on ? "diaktifkan" : "dimatikan"}`);
  });
  $("tgl-body").addEventListener("change", async (ev) => {
    const on = (ev.target as HTMLInputElement).checked;
    await saveSettings({ netBodiesEnabled: on });
    const cur = await loadSettings();
    renderToggles(cur.jsEvalEnabled, cur.netCaptureEnabled, cur.netBodiesEnabled);
    toast(`Capture body ${on ? "diaktifkan" : "dimatikan"}`);
  });
  $("btn-clear").addEventListener("click", async () => {
    await chrome.storage.local.set({ activityLog: [] });
    await renderLog();
    toast("Log dibersihkan");
  });
  $("btn-diag-copy").addEventListener("click", async () => {
    const payload = await readDiag(500);
    await copyText(diagText(payload), "Log diagnostik disalin");
  });
  $("btn-diag-clear").addEventListener("click", async () => {
    await chrome.runtime.sendMessage({ type: "remora:diag-clear" }).catch(() => null);
    await renderDiag();
    toast("Diagnostik dibersihkan");
  });
  $("docs-link").addEventListener("click", (ev) => {
    ev.preventDefault();
    void chrome.tabs.create({ url: "https://github.com" });
    toast("Docs: lihat docs/ di repo Remora");
  });
}

void init();
