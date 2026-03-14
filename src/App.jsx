import { useState, useRef, useCallback } from "react";

/* ─────────────────────────────────────────────
   Google Font injection
───────────────────────────────────────────── */
const fontLink = document.createElement("link");
fontLink.rel = "stylesheet";
fontLink.href =
  "https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@300;400;500;600;700;800&family=Barlow:wght@300;400;500&display=swap";
document.head.appendChild(fontLink);

/* ─────────────────────────────────────────────
   Design tokens
───────────────────────────────────────────── */
const T = {
  bg:       "#0a0a0a",
  bg2:      "#111111",
  surface:  "#161616",
  surface2: "#1e1e1e",
  border:   "rgba(255,255,255,0.07)",
  border2:  "rgba(255,255,255,0.13)",
  text:     "#f0ede8",
  muted:    "#5e5a56",
  accent:   "#e8602c",
  accent2:  "#f0875a",
  accent3:  "#ffb347",
  danger:   "#e05050",
  warn:     "#e8a030",
  fontDisp: "'Barlow Condensed', sans-serif",
  font:     "'Barlow', sans-serif",
};

/* ─────────────────────────────────────────────
   Helpers
───────────────────────────────────────────── */
function formatSize(b) {
  if (b < 1024) return b + " B";
  if (b < 1048576) return (b / 1024).toFixed(1) + " KB";
  return (b / 1048576).toFixed(1) + " MB";
}
function formatTimestamp(secs) {
  if (secs == null) return "0:00";
  const m = Math.floor(secs / 60), s = Math.floor(secs % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}
function formatDuration(secs) {
  if (!secs && secs !== 0) return "—";
  const m = Math.floor(secs / 60), s = Math.floor(secs % 60);
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}
function readFileToBuffer(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload  = (e) => res(e.target.result);
    r.onerror = ()  => rej(new Error("Failed to read file"));
    r.readAsArrayBuffer(file);
  });
}

/* ─────────────────────────────────────────────
   Global styles injected once
───────────────────────────────────────────── */
const GLOBAL_CSS = `
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  html { scroll-behavior: smooth; }
  body {
    background: ${T.bg};
    color: ${T.text};
    font-family: ${T.font};
    font-weight: 300;
    -webkit-font-smoothing: antialiased;
  }
  ::-webkit-scrollbar { width: 4px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: ${T.border2}; border-radius: 2px; }

  @keyframes slideIn {
    from { opacity: 0; transform: translateY(-8px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes fadeIn {
    from { opacity: 0; }
    to   { opacity: 1; }
  }
  @keyframes glowPulse {
    0%, 100% { opacity: 0.18; }
    50%       { opacity: 0.32; }
  }

  .drop-zone-hover { border-color: ${T.accent} !important; background: rgba(232,96,44,0.04) !important; }
  .drop-zone-hover .drop-glow { opacity: 1 !important; }
  .drop-has-file  { border-style: solid !important; border-color: ${T.accent2} !important; }

  .tx-btn-active:hover:not(:disabled) {
    background: ${T.accent2} !important;
    transform: translateY(-1px);
  }
  .tx-btn-active:active:not(:disabled) { transform: translateY(0) !important; }

  .nav-link { color: ${T.muted}; text-decoration: none; transition: color 0.2s; }
  .nav-link:hover { color: ${T.text}; }
  .nav-link.active { color: ${T.accent2}; }

  .tab-btn { transition: color 0.15s, background 0.15s; }
  .tab-btn:hover:not(.tab-active) { color: ${T.text} !important; }

  .copy-btn-el:hover { border-color: ${T.accent} !important; color: ${T.accent2} !important; }
  .clear-btn-el:hover { color: ${T.danger} !important; }
  .browse-btn-el:hover { background: ${T.accent} !important; color: #fff !important; }

  .meta-card { transition: border-color 0.2s; }
  .meta-card:hover { border-color: ${T.border2} !important; }

  .seg-row:last-child { border-bottom: none !important; margin-bottom: 0 !important; padding-bottom: 0 !important; }

  code {
    background: rgba(255,255,255,0.07);
    padding: 1px 6px; border-radius: 3px;
    font-size: 11px;
  }
`;

const styleEl = document.createElement("style");
styleEl.textContent = GLOBAL_CSS;
document.head.appendChild(styleEl);

/* ─────────────────────────────────────────────
   SVG icons
───────────────────────────────────────────── */
const IconMic = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
    <path d="M12 3a4 4 0 014 4v5a4 4 0 01-8 0V7a4 4 0 014-4z" stroke={T.muted} strokeWidth="1.2"/>
    <path d="M6 11a6 6 0 0012 0M12 17v4M8 21h8" stroke={T.muted} strokeWidth="1.2" strokeLinecap="round"/>
  </svg>
);

const IconUpload = () => (
  <svg viewBox="0 0 20 20" fill="none" width="20" height="20">
    <path d="M6 13c0 2.21 1.79 4 4 4s4-1.79 4-4" stroke={T.accent} strokeWidth="1.3" strokeLinecap="round"/>
    <path d="M10 3v10M7 6l3-3 3 3" stroke={T.accent} strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const IconSearch = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
    <circle cx="6" cy="6" r="4.5" stroke="currentColor" strokeWidth="1.2"/>
    <path d="M10 10l2.5 2.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
  </svg>
);

const IconMenu = () => (
  <svg width="14" height="10" viewBox="0 0 14 10" fill="none">
    <path d="M0 1h14M0 5h14M0 9h14" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
  </svg>
);

/* ─────────────────────────────────────────────
   Logo waveform
───────────────────────────────────────────── */
const LogoMark = () => (
  <svg viewBox="0 0 36 36" fill="none" width="36" height="36">
    <rect x="4"  y="18" width="4" height="14" rx="1" fill={T.accent} opacity="0.45"/>
    <rect x="10" y="10" width="4" height="22" rx="1" fill={T.accent} opacity="0.65"/>
    <rect x="16" y="4"  width="4" height="28" rx="1" fill={T.accent}/>
    <rect x="22" y="10" width="4" height="22" rx="1" fill={T.accent} opacity="0.65"/>
    <rect x="28" y="18" width="4" height="14" rx="1" fill={T.accent} opacity="0.45"/>
  </svg>
);

/* ─────────────────────────────────────────────
   Navbar
───────────────────────────────────────────── */
function Navbar() {
  const s = {
    nav: {
      position: "fixed", top: 0, left: 0, right: 0, zIndex: 100,
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "0 3rem", height: 68,
      background: "rgba(10,10,10,0.92)",
      backdropFilter: "blur(14px)",
      borderBottom: `1px solid ${T.border}`,
    },
    logo: { display: "flex", alignItems: "center", gap: 10, textDecoration: "none" },
    logoText: {
      fontFamily: T.fontDisp, fontWeight: 700, fontSize: 13,
      letterSpacing: "2px", textTransform: "uppercase", color: T.text, lineHeight: 1.2,
    },
    logoSub: {
      display: "block", fontWeight: 300, letterSpacing: "3px",
      color: T.muted, fontSize: 9, textTransform: "uppercase",
    },
    links: { display: "flex", alignItems: "center", gap: "2rem", listStyle: "none" },
    link: {
      fontFamily: T.fontDisp, fontSize: 12, fontWeight: 500,
      letterSpacing: "1.5px", textTransform: "uppercase",
    },
    iconBtn: {
      width: 38, height: 38,
      background: T.surface2, border: `1px solid ${T.border2}`,
      borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
      cursor: "pointer", color: T.muted,
    },
  };

  const links = ["Our Services", "Transcription", "About Us", "Careers", "Contact Us"];

  return (
    <nav style={s.nav}>
      <a href="#" style={s.logo}>
        <LogoMark />
        <div style={s.logoText}>
          Volga Partners
          <span style={s.logoSub}>Audio Intelligence</span>
        </div>
      </a>

      <ul style={s.links}>
        {links.map((lbl) => (
          <li key={lbl}>
            <a
              href="#"
              style={s.link}
              className={`nav-link${lbl === "Transcription" ? " active" : ""}`}
            >
              {lbl === "Transcription" ? null : <span style={{ color: T.muted, marginRight: 6, fontSize: 9 }}>○</span>}
              {lbl}
            </a>
          </li>
        ))}
      </ul>

      <div style={{ display: "flex", gap: 10 }}>
        <button style={s.iconBtn}><IconSearch /></button>
        <button style={s.iconBtn}><IconMenu /></button>
      </div>
    </nav>
  );
}

/* ─────────────────────────────────────────────
   Hero
───────────────────────────────────────────── */
function Hero() {
  const s = {
    hero: {
      position: "relative", height: 220, marginTop: 68,
      overflow: "hidden", display: "flex", alignItems: "flex-end",
    },
    bg: {
      position: "absolute", inset: 0,
      background: "linear-gradient(135deg,#1a0800 0%,#0d0500 30%,#0a0a0a 70%)",
    },
    grid: {
      position: "absolute", inset: 0,
      backgroundImage: `linear-gradient(rgba(232,96,44,0.04) 1px,transparent 1px),
                        linear-gradient(90deg,rgba(232,96,44,0.04) 1px,transparent 1px)`,
      backgroundSize: "80px 80px",
    },
    glow: {
      position: "absolute", bottom: -60, right: -60,
      width: 600, height: 400,
      background: "radial-gradient(ellipse,rgba(232,96,44,0.22) 0%,transparent 65%)",
      animation: "glowPulse 4s ease-in-out infinite",
    },
    content: { position: "relative", zIndex: 2, padding: "0 3rem 3.5rem", width: "100%" },
    eyebrow: {
      fontFamily: T.fontDisp, fontSize: 11, fontWeight: 500,
      letterSpacing: "4px", textTransform: "uppercase",
      color: T.accent, marginBottom: "1rem",
      display: "flex", alignItems: "center", gap: 12,
    },
    eyebrowLine: { display: "inline-block", width: 32, height: 1, background: T.accent },
    title: {
      fontFamily: T.fontDisp,
      fontSize: "clamp(48px,7vw,84px)",
      fontWeight: 800, textTransform: "uppercase",
      letterSpacing: "-1px", lineHeight: 0.9, color: T.text,
    },
    dots: {
      position: "absolute", bottom: "1.5rem", left: "50%", transform: "translateX(-50%)",
      display: "flex", gap: 8,
    },
  };

  return (
    <div style={s.hero}>
      <div style={s.bg} />
      <div style={s.grid} />
      <div style={s.glow} />

      <div style={s.content}>
        <div style={s.eyebrow}>
          <span style={s.eyebrowLine} />
          Transcription Platform
        </div>
        <h1 style={s.title}>
          Transcribe Your<br />
          <span style={{ color: T.accent2 }}>Audio Files</span>
        </h1>
      </div>

      <div style={s.dots}>
        {[true, false].map((active, i) => (
          <div
            key={i}
            style={{
              height: 2, borderRadius: 2,
              background: active ? T.accent2 : "rgba(255,255,255,0.2)",
              width: active ? 28 : 18,
              transition: "width 0.3s, background 0.3s",
            }}
          />
        ))}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   SectionLabel
───────────────────────────────────────────── */
function SectionLabel({ children }) {
  return (
    <div style={{
      fontFamily: T.fontDisp, fontSize: 10, fontWeight: 600,
      letterSpacing: "3px", textTransform: "uppercase",
      color: T.muted, marginBottom: "1.5rem",
      display: "flex", alignItems: "center", gap: 10,
    }}>
      {children}
      <span style={{ flex: 1, height: 1, background: T.border2 }} />
    </div>
  );
}

/* ─────────────────────────────────────────────
   LogBox
───────────────────────────────────────────── */
const LOG_ICONS = { ok: "✓", err: "✕", spin: "…", info: "i" };
const LOG_COLORS = { ok: T.text, err: T.danger, spin: T.warn, info: T.muted };
const ICON_COLORS = { ok: "#7ec86a", err: T.danger, spin: T.warn, info: T.muted };

function LogBox({ logs }) {
  if (!logs.length) return null;
  return (
    <div style={{
      background: T.surface, border: `1px solid ${T.border2}`,
      borderRadius: 8, padding: "14px 16px", marginBottom: "1.5rem",
      fontFamily: "'Courier New', monospace", fontSize: 12,
      animation: "fadeIn 0.2s ease",
    }}>
      {logs.map((entry, i) => (
        <div key={i} style={{ display: "flex", gap: 10, lineHeight: 2, color: LOG_COLORS[entry.type] }}>
          <span style={{ flexShrink: 0, width: 14, textAlign: "center", color: ICON_COLORS[entry.type] }}>
            {LOG_ICONS[entry.type]}
          </span>
          <span dangerouslySetInnerHTML={{ __html: entry.html }} />
        </div>
      ))}
    </div>
  );
}

/* ─────────────────────────────────────────────
   ProgressBar
───────────────────────────────────────────── */
function ProgressBar({ label, pct }) {
  return (
    <div style={{ marginBottom: "1.5rem" }}>
      <div style={{
        display: "flex", justifyContent: "space-between",
        fontFamily: T.fontDisp, fontSize: 10, fontWeight: 500,
        letterSpacing: "2px", textTransform: "uppercase",
        color: T.muted, marginBottom: 8,
      }}>
        <span>{label}</span>
        <span>{pct > 0 ? Math.round(pct) + "%" : ""}</span>
      </div>
      <div style={{ background: T.surface2, borderRadius: 2, height: 2, overflow: "hidden" }}>
        <div style={{
          height: "100%", borderRadius: 2,
          background: `linear-gradient(90deg,${T.accent},${T.accent3})`,
          width: pct + "%", transition: "width 0.3s ease",
        }} />
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   MetaGrid
───────────────────────────────────────────── */
function MetaGrid({ data }) {
  const segs = data.segments || [];
  const dur  = segs.length ? segs[segs.length - 1].end : null;
  const items = [
    { key: "job_id",   val: data.job_id ? data.job_id.slice(0, 10) + "…" : "—" },
    { key: "language", val: data.language || "—", accent: true },
    { key: "duration", val: formatDuration(dur) },
    { key: "segments", val: String(segs.length) },
  ];
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: "1.5rem" }}>
      {items.map((item) => (
        <div
          key={item.key}
          className="meta-card"
          style={{
            background: T.surface, border: `1px solid ${T.border}`,
            borderRadius: 6, padding: 14,
          }}
        >
          <div style={{
            fontFamily: T.fontDisp, fontSize: 9, fontWeight: 600,
            letterSpacing: "2.5px", textTransform: "uppercase",
            color: T.muted, marginBottom: 6,
          }}>
            {item.key}
          </div>
          <div style={{
            fontFamily: T.fontDisp, fontSize: 16, fontWeight: 600,
            color: item.accent ? T.accent2 : T.text,
          }}>
            {item.val}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ─────────────────────────────────────────────
   TranscriptPanel
───────────────────────────────────────────── */
function TranscriptPanel({ data }) {
  const [activeTab, setActiveTab] = useState("segments");
  const [copied, setCopied] = useState(false);
  const segments = data.segments || [];
  const fullText = data.text || segments.map((s) => s.text).join(" ");

  function handleCopy() {
    navigator.clipboard.writeText(fullText).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  const tabStyle = (active) => ({
    fontFamily: T.fontDisp, fontSize: 10, fontWeight: 600,
    letterSpacing: "2px", textTransform: "uppercase",
    color: active ? T.accent2 : T.muted,
    padding: "5px 14px", borderRadius: 4,
    cursor: "pointer", border: "none",
    background: active ? "rgba(232,96,44,0.1)" : "transparent",
    fontFamily: T.fontDisp,
  });

  return (
    <div style={{ animation: "fadeIn 0.3s ease" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
        <div style={{ display: "flex", gap: 4 }}>
          <button
            className="tab-btn"
            style={tabStyle(activeTab === "segments")}
            onClick={() => setActiveTab("segments")}
          >
            Segments
          </button>
          <button
            className="tab-btn"
            style={tabStyle(activeTab === "full")}
            onClick={() => setActiveTab("full")}
          >
            Full Text
          </button>
        </div>
        <button
          className="copy-btn-el"
          onClick={handleCopy}
          style={{
            fontFamily: T.fontDisp, fontSize: 10, fontWeight: 600,
            letterSpacing: "2px", textTransform: "uppercase",
            color: T.muted, background: "transparent",
            border: `1px solid ${T.border2}`, borderRadius: 4,
            padding: "5px 14px", cursor: "pointer",
          }}
        >
          {copied ? "Copied!" : "Copy"}
        </button>
      </div>

      <div style={{
        background: T.surface, border: `1px solid ${T.border}`,
        borderRadius: 8, padding: "1.25rem",
        maxHeight: 320, overflowY: "auto",
        marginBottom: "1.5rem", scrollbarWidth: "thin",
      }}>
        {activeTab === "segments" ? (
          segments.length > 0 ? (
            segments.map((seg, i) => (
              <div
                key={i}
                className="seg-row"
                style={{
                  display: "grid", gridTemplateColumns: "64px 1fr",
                  gap: 14, alignItems: "baseline",
                  marginBottom: 12, paddingBottom: 12,
                  borderBottom: `1px solid ${T.border}`,
                }}
              >
                <span style={{
                  fontFamily: T.fontDisp, fontSize: 10, fontWeight: 600,
                  letterSpacing: "1px", color: T.accent2, opacity: 0.8, textAlign: "right",
                }}>
                  {formatTimestamp(seg.start)}
                </span>
                <span style={{
                  fontFamily: T.fontDisp, fontSize: 15, fontWeight: 300,
                  color: T.text, lineHeight: 1.7,
                }}>
                  {seg.text.trim()}
                </span>
              </div>
            ))
          ) : (
            <p style={{ fontFamily: T.fontDisp, fontSize: 16, fontWeight: 300, color: T.text, lineHeight: 1.9 }}>
              {fullText}
            </p>
          )
        ) : (
          <p style={{ fontFamily: T.fontDisp, fontSize: 16, fontWeight: 300, color: T.text, lineHeight: 1.9 }}>
            {fullText}
          </p>
        )}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   LEFT PANEL — Upload & Controls
───────────────────────────────────────────── */
  function UploadPanel({ onResult }) {

    const DEFAULT_API =
      process.env.NODE_ENV === "production"
        ? "https://audio-transcriber-backend-7ol9.onrender.com/transcribe"
        : "http://127.0.0.1:8000/transcribe";

    const [apiUrl,    setApiUrl]    = useState(DEFAULT_API);
    // const [apiUrl, setApiUrl] = useState(`${import.meta.env.VITE_API_URL}/transcribe`);
    const [fileMeta,  setFileMeta]  = useState(null);
    const [isDragOver,setIsDragOver]= useState(false);
    const [logs,      setLogs]      = useState([]);
    const [progress,  setProgress]  = useState({ visible: false, label: "", pct: 0 });
    const [loading,   setLoading]   = useState(false);

    const fileInputRef = useRef(null);
    const fileBufferRef = useRef(null);
    const fakeTimerRef  = useRef(null);

    const addLog = useCallback((type, html) => {
      setLogs((prev) => [...prev, { type, html }]);
    }, []);

    async function applyFile(file) {
      try {
        const buffer = await readFileToBuffer(file);
        fileBufferRef.current = buffer;

        setFileMeta({
          name: file.name,
          size: file.size,
          type: file.type || "application/octet-stream"
        });

        setLogs([]);
        onResult(null);
        setProgress({ visible: false, label: "", pct: 0 });

      } catch (err) {
        addLog("err", "Could not read file: " + err.message);
      }
    }
  

  function handleFileChange(e) {
    if (e.target.files?.[0]) applyFile(e.target.files[0]);
  }

  function resetAll() {
    if (fileInputRef.current) fileInputRef.current.value = "";
    fileBufferRef.current = null;
    setFileMeta(null);
    setLogs([]);
    onResult(null);
    setProgress({ visible: false, label: "", pct: 0 });
    setLoading(false);
    if (fakeTimerRef.current) clearInterval(fakeTimerRef.current);
  }

  async function transcribeAudio() {
    if (!fileMeta || !fileBufferRef.current || loading) return;

    setLogs([]);
    onResult(null);
    setLoading(true);
    setProgress({ visible: true, label: "Connecting...", pct: 5 });

    const log = (type, html) => setLogs((prev) => [...prev, { type, html }]);
    log("spin", `Connecting to <b>${apiUrl}</b>…`);

    let fakeVal = 5;
    if (fakeTimerRef.current) clearInterval(fakeTimerRef.current);
    fakeTimerRef.current = setInterval(() => {
      fakeVal = Math.min(fakeVal + Math.random() * 3, 88);
      setProgress({
        visible: true,
        pct: fakeVal,
        label:
          fakeVal > 60 ? "Processing segments..." :
          fakeVal > 25 ? "Transcribing..." : "Uploading...",
      });
    }, 500);

    try {
      const blob = new Blob([fileBufferRef.current], { type: fileMeta.type });
      const formData = new FormData();
      formData.append("file", blob, fileMeta.name);

      log("ok",   `File loaded — <b>${fileMeta.name}</b> (${formatSize(fileMeta.size)})`);
      log("spin", "Sending POST request…");

      const res = await fetch(apiUrl, { method: "POST", body: formData });
      clearInterval(fakeTimerRef.current);
      log("ok", `Server responded — HTTP <b>${res.status}</b>`);

      if (!res.ok) {
        let detail = `HTTP ${res.status} ${res.statusText}`;
        try { const b = await res.json(); if (b.detail) detail = b.detail; } catch (_) {}
        throw new Error(detail);
      }

      const data = await res.json();
      setProgress({ visible: true, label: "Done.", pct: 100 });
      log("ok", "Transcription complete.");

      setTimeout(() => {
        setProgress({ visible: false, label: "", pct: 0 });
        onResult(data);
      }, 400);
    } catch (err) {
      clearInterval(fakeTimerRef.current);
      setProgress({ visible: false, label: "", pct: 0 });

      let msg = err.message || String(err);
      if (/failed to fetch|networkerror|connection refused|err_connection/i.test(msg)) {
        msg = `Cannot reach <b>${apiUrl}</b> — is FastAPI running?<br>`
            + `Start with: <code>uvicorn main:app --reload</code>`;
      } else if (/cors/i.test(msg)) {
        msg = `CORS blocked — add your origin to FastAPI's <code>allow_origins</code>.`;
      }
      log("err",  msg);
      log("info", "Open DevTools → Console (F12) for the full trace.");
    }

    setLoading(false);
  }

  /* ── panel styles ── */
  const s = {
    endpointBar: {
      display: "flex", alignItems: "center", gap: 8,
      background: T.surface, border: `1px solid ${T.border2}`,
      borderRadius: 6, padding: "10px 14px", marginBottom: "2rem",
    },
    methodBadge: {
      fontFamily: T.fontDisp, fontSize: 10, fontWeight: 700,
      letterSpacing: "1px", color: T.accent2,
      background: "rgba(232,96,44,0.12)",
      border: "1px solid rgba(232,96,44,0.25)",
      padding: "2px 10px", borderRadius: 3, flexShrink: 0,
    },
    urlInput: {
      background: "transparent", border: "none",
      color: T.muted, fontFamily: T.font, fontSize: 12,
      outline: "none", flex: 1, minWidth: 0,
    },
    dropZone: {
      border: `1.5px dashed ${isDragOver ? T.accent : fileMeta ? T.accent2 : T.border2}`,
      borderStyle: fileMeta ? "solid" : "dashed",
      borderRadius: 10, padding: "2.5rem 2rem",
      textAlign: "center",
      background: isDragOver ? "rgba(232,96,44,0.04)" : T.surface,
      marginBottom: "1rem",
      cursor: "pointer", position: "relative", overflow: "hidden",
      transition: "border-color 0.2s, background 0.2s",
    },
    dropGlow: {
      position: "absolute", inset: 0,
      background: "radial-gradient(ellipse at center,rgba(232,96,44,0.06) 0%,transparent 70%)",
      opacity: isDragOver ? 1 : 0, transition: "opacity 0.3s", pointerEvents: "none",
    },
    dropIcon: {
      width: 48, height: 48, margin: "0 auto 1.2rem",
      background: "rgba(232,96,44,0.10)",
      border: "1px solid rgba(232,96,44,0.2)",
      borderRadius: "50%",
      display: "flex", alignItems: "center", justifyContent: "center",
    },
    fileInfoBar: {
      display: "flex", alignItems: "center", gap: 12,
      background: T.surface2, border: `1px solid ${T.accent2}`,
      borderRadius: 6, padding: "12px 16px", marginBottom: "1.5rem",
      animation: "slideIn 0.25s ease",
    },
    txBtn: {
      width: "100%", padding: 14, border: "none", borderRadius: 6,
      fontFamily: T.fontDisp, fontSize: 14, fontWeight: 700,
      letterSpacing: "2.5px", textTransform: "uppercase",
      cursor: (!fileMeta || loading) ? "not-allowed" : "pointer",
      marginBottom: "1.5rem",
      background: (!fileMeta || loading) ? T.surface2 : T.accent,
      color:      (!fileMeta || loading) ? T.muted : "#fff",
      opacity:    (!fileMeta || loading) ? 0.5 : 1,
      transition: "all 0.2s",
    },
  };

  return (
    <div style={{ padding: "3rem", borderRight: `1px solid ${T.border}` }}>
      <SectionLabel>Upload &amp; Configure</SectionLabel>

      {/* Endpoint bar */}
      <div style={s.endpointBar}>
        <span style={s.methodBadge}>POST</span>
        <input
          style={s.urlInput}
          value={apiUrl}
          onChange={(e) => setApiUrl(e.target.value)}
          spellCheck={false}
        />
      </div>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".mp3,.wav,.m4a,.mp4,.aac,.flac,.ogg"
        style={{ display: "none" }}
        onChange={handleFileChange}
      />

      {/* Drop zone */}
      <div
        style={s.dropZone}
        onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
        onDragLeave={(e) => { e.preventDefault(); setIsDragOver(false); }}
        onDrop={(e) => {
          e.preventDefault(); setIsDragOver(false);
          if (e.dataTransfer.files?.[0]) applyFile(e.dataTransfer.files[0]);
        }}
      >
        <div style={s.dropGlow} />
        <div style={s.dropIcon}><IconUpload /></div>
        <p style={{
          fontFamily: T.fontDisp, fontSize: 18, fontWeight: 600,
          textTransform: "uppercase", letterSpacing: "1px",
          color: T.text, marginBottom: 6,
        }}>
          Drop Audio Here
        </p>
        <p style={{ fontSize: 11, color: T.muted, marginBottom: "1.5rem", letterSpacing: "0.5px" }}>
          mp3 · wav · m4a · mp4 · aac · flac · ogg
        </p>
        <button
          className="browse-btn-el"
          type="button"
          style={{
            display: "inline-block", padding: "8px 24px",
            border: `1px solid ${T.accent}`, borderRadius: 4,
            fontFamily: T.fontDisp, fontSize: 11, fontWeight: 600,
            letterSpacing: "2px", textTransform: "uppercase",
            color: T.accent2, background: "transparent", cursor: "pointer",
            transition: "background 0.2s, color 0.2s",
          }}
          onClick={() => fileInputRef.current?.click()}
        >
          Browse File
        </button>
      </div>

      {/* File info */}
      {fileMeta && (
        <div style={s.fileInfoBar}>
          <div style={{ width: 8, height: 8, borderRadius: "50%", background: T.accent2, flexShrink: 0 }} />
          <span style={{ flex: 1, fontSize: 12, color: T.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {fileMeta.name}
          </span>
          <span style={{ fontSize: 11, color: T.muted, flexShrink: 0 }}>
            {formatSize(fileMeta.size)}
          </span>
          <button
            className="clear-btn-el"
            type="button"
            style={{ background: "none", border: "none", color: T.muted, cursor: "pointer", fontSize: 18, lineHeight: 1, padding: "0 2px", transition: "color 0.15s" }}
            onClick={resetAll}
          >
            ×
          </button>
        </div>
      )}

      {/* Transcribe button */}
      <button
        type="button"
        className={(!fileMeta || loading) ? "" : "tx-btn-active"}
        style={s.txBtn}
        disabled={!fileMeta || loading}
        onClick={transcribeAudio}
      >
        {loading ? "Transcribing..." : "Transcribe Audio"}
      </button>

      {/* Logs */}
      <LogBox logs={logs} />

      {/* Progress */}
      {progress.visible && <ProgressBar label={progress.label} pct={progress.pct} />}

      {/* Reset */}
      {logs.length > 0 && (
        <button
          type="button"
          style={{
            fontFamily: T.fontDisp, fontSize: 10, fontWeight: 600,
            letterSpacing: "2.5px", textTransform: "uppercase",
            color: T.muted, textAlign: "center", cursor: "pointer",
            background: "none", border: "none", width: "100%", display: "block",
            textDecoration: "underline", textUnderlineOffset: 4,
            padding: "8px 0", transition: "color 0.15s",
          }}
          onClick={resetAll}
        >
          Start Over
        </button>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────
   RIGHT PANEL — Results
───────────────────────────────────────────── */
function ResultPanel({ result }) {
  return (
    <div style={{ padding: "3rem", background: T.bg2 }}>
      <SectionLabel>Transcription Result</SectionLabel>

      {!result ? (
        <div style={{ paddingTop: "4rem", textAlign: "center" }}>
          <div style={{
            width: 60, height: 60, margin: "0 auto 1.5rem",
            background: T.surface, border: `1px solid ${T.border2}`,
            borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <IconMic />
          </div>
          <p style={{
            fontFamily: T.fontDisp, fontSize: 13, fontWeight: 600,
            letterSpacing: "2px", textTransform: "uppercase",
            color: T.muted, marginBottom: 8,
          }}>
            Awaiting Input
          </p>
          <p style={{ fontSize: 12, color: T.muted, maxWidth: 240, margin: "0 auto", lineHeight: 1.7 }}>
            Upload an audio file and hit <em>Transcribe Audio</em> to begin.
          </p>
        </div>
      ) : (
        <div style={{ animation: "fadeIn 0.3s ease" }}>
          <MetaGrid data={result} />
          <TranscriptPanel data={result} />
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────
   Footer
───────────────────────────────────────────── */
function Footer() {
  return (
    <footer style={{
      borderTop: `1px solid ${T.border}`,
      padding: "1.5rem 3rem",
      display: "flex", alignItems: "center", justifyContent: "space-between",
    }}>
      <div style={{
        fontFamily: T.fontDisp, fontSize: 10, fontWeight: 600,
        letterSpacing: "3px", textTransform: "uppercase", color: T.muted,
      }}>
        <span style={{ color: T.accent2 }}>Volga Partners</span>
        &nbsp;·&nbsp;Audio Intelligence Platform
      </div>
      <div style={{ display: "flex", gap: "2rem" }}>
        {["Privacy", "Terms", "Support"].map((lbl) => (
          <a
            key={lbl}
            href="#"
            className="nav-link"
            style={{
              fontFamily: T.fontDisp, fontSize: 10, fontWeight: 500,
              letterSpacing: "2px", textTransform: "uppercase",
            }}
          >
            {lbl}
          </a>
        ))}
      </div>
    </footer>
  );
}

/* ─────────────────────────────────────────────
   Root App
───────────────────────────────────────────── */
export default function App() {
  const [result, setResult] = useState(null);

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <Navbar />
      <Hero />

      <div style={{
        display: "grid", gridTemplateColumns: "1fr 1fr",
        flex: 1, minHeight: 600,
      }}>
        <UploadPanel onResult={setResult} />
        <ResultPanel result={result} />
      </div>

      <Footer />
    </div>
  );
}