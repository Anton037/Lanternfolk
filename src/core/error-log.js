// Bounded local error history and the copyable crash/settings report.

const RL_LOG_VERSION = typeof __RL_VERSION__ === "undefined" ? "dev" : __RL_VERSION__,
  LOG_KEY = "riftline.log.v4";
const errorLog = [];
let logContext = {};
function saveErrorLog() {
  try {
    if (globalThis.localStorage) {
      localStorage.setItem(LOG_KEY, JSON.stringify(errorLog));
    }
  } catch {}
}
try {
  let saved = globalThis.localStorage && localStorage.getItem(LOG_KEY);
  if (saved) {
    let entries = JSON.parse(saved);
    if (Array.isArray(entries)) {
      entries.slice(-30).forEach((entry) => {
        if (entry && entry.v === RL_LOG_VERSION) {
          errorLog.push(entry);
        }
      });
    }
  }
} catch {}
try {
  if (globalThis.localStorage)
    for (let i = localStorage.length - 1; i >= 0; i--) {
      let key = localStorage.key(i);
      if (key && (key.startsWith("riftline.log.v2.") || key === "riftline.log.v3")) {
        localStorage.removeItem(key);
      }
    }
} catch {}
function setLogContext(context) {
  logContext = { ...logContext, ...context };
}
function logError(where, error) {
  let errorObj = error && typeof error === "object" ? error : null,
    cause = errorObj && errorObj.error ? errorObj.error : errorObj && errorObj.reason ? errorObj.reason : error,
    msg = String((cause && cause.message) || (errorObj && errorObj.message) || cause || "unknown").slice(0, 300),
    file = String((errorObj && (errorObj.filename || errorObj.fileName || "")) || "").slice(0, 500),
    line = Number(errorObj && (errorObj.lineno || errorObj.line || 0)) || 0,
    col = Number(errorObj && (errorObj.colno || errorObj.column || 0)) || 0,
    stack = String((cause && cause.stack) || "")
      .split(
        `
`,
      )
      .slice(0, 6)
      .join(
        `
`,
      )
      .slice(0, 1000),
    location = file ? `${file}:${line}:${col}` : "";
  if (location && msg.endsWith("Script error.")) msg += ` @ ${location}`;
  let now = new Date().toISOString(),
    existing = errorLog.find(
      (item) =>
        item.msg === msg && item.where === where && item.file === file && item.line === line && item.col === col,
    );
  if (existing) {
    existing.n++;
    existing.last = now;
  } else {
    for (
      errorLog.push({
        where: where,
        msg: msg,
        stack: stack,
        n: 1,
        first: now,
        last: now,
        v: logContext.version || RL_LOG_VERSION,
        file: file,
        line: line,
        col: col,
      });
      errorLog.length > 30;
    )
      errorLog.shift();
    if (typeof window !== "undefined") {
      console.error("[riftline]", where, error);
    }
  }
  saveErrorLog();
}
function buildReport() {
  let lines = [
    "Riftline " + (logContext.version || RL_LOG_VERSION) + " " + (logContext.build || ""),
    "Mode: " + (logContext.mode || "?"),
    "UA: " + (typeof navigator < "u" ? navigator.userAgent : "node"),
    "Screen: " + (typeof window < "u" ? `${window.innerWidth}x${window.innerHeight} @${window.devicePixelRatio}` : "-"),
    "GPU: " + (logContext.gpu || "?"),
    "Time: " + new Date().toISOString(),
    "",
  ];
  if (!errorLog.length) {
    lines.push("", "Errors: none recorded.");
  }
  for (let item of errorLog) {
    let location = item.file ? ` @ ${item.file}:${item.line || 0}:${item.col || 0}` : "";
    lines.push(
      `[${item.where}] ${item.msg}  (x${item.n}, v${item.v}${location}, first ${item.first}, last ${item.last})`,
    );
    if (item.stack) {
      lines.push(
        item.stack
          .split(
            `
`,
          )
          .map((line) => "    " + line.trim()).join(`
`),
      );
    }
  }
  return lines.join(`
`);
}

if (typeof window !== "undefined") {
  window.addEventListener("error", (event) => logError("window", event));
  window.addEventListener("unhandledrejection", (event) => logError("promise", event.reason || event));
}

export { buildReport, logError, setLogContext };
