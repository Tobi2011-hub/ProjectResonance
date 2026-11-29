// Install a global error handler so unexpected failures show a friendly message
// instead of a blank screen, and so the console names the file/function involved.
// This handler catches both synchronous errors (window.error) and asynchronous
// errors (unhandled promise rejections, asset loading failures, level loading errors).
// All errors are logged with full technical details to the browser console
// and shown to the player in a collapsible "Details" section with a Copy button.

function loadSave() {
  try {
    const data = localStorage.getItem("resonance-save");
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
}

window.addEventListener("error", (event) => {
  const msg = event.message || "Unknown error";
  const stack = event.error?.stack || "No stack trace available";
  console.error("[main.jsx] Uncaught error:", { message: msg, stack, file: event.filename, line: event.lineno, col: event.colno });

  const root = document.getElementById("root");
  if (root && !root.dataset.errorShown) {
    root.dataset.errorShown = "1";
    const err = event.error || new Error(event.message);
    const stack = err.stack || "No stack trace available";
    const msg = err.message || event.message || "Unknown error";
    const file = event.filename || "unknown";
    const line = event.lineno || "unknown";
    const col = event.colno || "unknown";
    const save = loadSave();
    const currentLevelId = save?.highestStage || 0;
    const currentMode = save?.settings?.difficulty || "normal";

    root.innerHTML = `<div style="padding:2rem;color:#e2e8f0;font-family:system-ui,sans-serif;max-width:800px;margin:0 auto;">
      <div style="background:#1a1a2e;border:1px solid #ff3d8b;border-radius:8px;padding:1.5rem;margin-bottom:1rem;">
        <h2 style="margin:0 0 0.5rem;color:#ff3d8b;font-size:1.2rem;">Something went wrong</h2>
        <p style="margin:0;color:#c6d2f2;">Reload to continue; your save is safe.</p>
      </div>
      <details style="background:#0a0d1c;border:1px solid #2a2f52;border-radius:8px;padding:1rem;">
        <summary style="cursor:pointer;color:#4be3ff;font-weight:bold;padding:0.5rem 0;">
          Technical Details (click to expand)
        </summary>
        <div style="font-family:monospace;font-size:0.8rem;color:#c6d2f2;white-space:pre-wrap;word-break:break-all;">
  <strong>Message:</strong> ${msg}<br>
  <strong>File:</strong> ${file}:${line}:${col}<br>
  <strong>Level ID:</strong> ${currentLevelId}<br>
  <strong>Mode:</strong> ${currentMode}<br>
  <strong>Stack:</strong> ${stack}
        </div>
        <div style="margin-top:1rem;">
          <button onclick="navigator.clipboard.writeText(\`${msg}\n${file}:${line}:${col}\nLevel: ${currentLevelId}\nMode: ${currentMode}\n${stack}\`);this.textContent='Copied!';setTimeout(()=>this.textContent='Copy to Clipboard',2000)" style="background:#4be3ff;color:#05060d;border:none;padding:0.5rem 1rem;border-radius:4px;cursor:pointer;font-family:inherit;">Copy to Clipboard</button>
        </div>
      </details>
    </div>`;
  }
});

window.addEventListener("unhandledrejection", (event) => {
  const reason = event.reason;
  const msg = reason?.message || String(reason);
  const stack = reason?.stack || "No stack trace available";
  console.error("[main.jsx] Unhandled promise rejection:", { message: msg, stack });

  const root = document.getElementById("root");
  if (root && !root.dataset.errorShown) {
    root.dataset.errorShown = "1";
    root.innerHTML = `<div style="padding:2rem;color:#e2e8f0;font-family:system-ui,sans-serif;max-width:800px;margin:0 auto;">
      <div style="background:#1a1a2e;border:1px solid #ff3d8b;border-radius:8px;padding:1.5rem;margin-bottom:1rem;">
        <h2 style="margin:0 0 0.5rem;color:#ff3d8b;font-size:1.2rem;">Something went wrong (Promise)</h2>
        <p style="margin:0;color:#c6d2f2;">Reload to continue; your save is safe.</p>
      </div>
      <details style="background:#0a0d1c;border:1px solid #2a2f52;border-radius:8px;padding:1rem;">
        <summary style="cursor:pointer;color:#4be3ff;font-weight:bold;padding:0.5rem 0;">
          Technical Details (click to expand)
        </summary>
        <div style="font-family:monospace;font-size:0.8rem;color:#c6d2f2;white-space:pre-wrap;word-break:break-all;">
  <strong>Message:</strong> ${msg}<br>
  <strong>Stack:</strong> ${stack}
        </div>
        <div style="margin-top:1rem;">
          <button onclick="navigator.clipboard.writeText(\`${msg}\n${stack}\`);this.textContent='Copied!';setTimeout(()=>this.textContent='Copy to Clipboard',2000)" style="background:#4be3ff;color:#05060d;border:none;padding:0.5rem 1rem;border-radius:4px;cursor:pointer;font-family:inherit;">Copy to Clipboard</button>
        </div>
      </details>
    </div>`;
  }
});

// Register Service Worker for offline support
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').then((registration) => {
      console.log('[SW] Service Worker registered:', registration.scope);
    }).catch((error) => {
      console.log('[SW] Service Worker registration failed:', error);
    });
  });
}

import React from 'react'
import ReactDOM from 'react-dom/client'
import App from '@/App.jsx'
import '@/index.css'
import '@/eclipse-console.css'
import { validateGameData } from '@/data/validateData'

const isValidateMode = new URLSearchParams(window.location.search).has('validate');
const validationResult = validateGameData({ verbose: isValidateMode });
if (isValidateMode) {
  window.__VALIDATE_DATA__ = validationResult;
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <App />
)