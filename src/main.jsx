// Install a global error handler so unexpected failures show a friendly message
// instead of a blank screen, and so the console names the file/function involved.
window.addEventListener("error", (event) => {
  // Log the full error with its source location for debugging.
  console.error("[main.jsx] Uncaught error:", event.error || event.message, "at", event.filename, event.lineno);
  // Show a friendly fallback message to the player with technical details.
  const root = document.getElementById("root");
  if (root && !root.dataset.errorShown) {
    root.dataset.errorShown = "1";
    const err = event.error || new Error(event.message);
    const stack = err.stack || "No stack trace available";
    const msg = err.message || event.message || "Unknown error";
    const file = event.filename || "unknown";
    const line = event.lineno || "unknown";
    const col = event.colno || "unknown";
    root.innerHTML = `
      <div style='padding:2rem;color:#e2e8f0;font-family:system-ui,sans-serif;max-width:800px;margin:0 auto;'>
        <div style='background:#1a1a2e;border:1px solid #ff3d8b;border-radius:8px;padding:1.5rem;margin-bottom:1rem;'>
          <h2 style='margin:0 0 0.5rem;color:#ff3d8b;font-size:1.2rem;'>Something went wrong</h2>
          <p style='margin:0;color:#c6d2f2;'>Reload to continue; your save is safe.</p>
        </div>
        <details style='background:#0a0d1c;border:1px solid #2a2f52;border-radius:8px;padding:1rem;'>
          <summary style='cursor:pointer;color:#4be3ff;font-weight:bold;padding:0.5rem 0;'>
            Technical Details (click to expand)
          </summary>
          <div style='font-family:monospace;font-size:0.8rem;color:#c6d2f2;white-space:pre-wrap;word-break:break-all;'>
<strong>Message:</strong> ${msg}
<strong>File:</strong> ${file}:${line}:${col}
<strong>Stack:</strong> ${stack}
          </div>
          <div style='margin-top:1rem;'>
            <button onclick="navigator.clipboard.writeText(\`${msg}\\n${file}:${line}:${col}\\n${stack}\`);this.textContent='Copied!';setTimeout(()=>this.textContent='Copy to Clipboard',2000)"
              style='background:#4be3ff;color:#05060d;border:none;padding:0.5rem 1rem;border-radius:4px;cursor:pointer;font-family:inherit;'>
              Copy to Clipboard
            </button>
          </div>
        </details>
      </div>
    `;
  }
});

// Also catch unhandled promise rejections
window.addEventListener("unhandledrejection", (event) => {
  console.error("[main.jsx] Unhandled promise rejection:", event.reason);
  const root = document.getElementById("root");
  if (root && !root.dataset.errorShown) {
    root.dataset.errorShown = "1";
    const reason = event.reason;
    const msg = reason?.message || String(reason);
    const stack = reason?.stack || "No stack trace available";
    root.innerHTML = `
      <div style='padding:2rem;color:#e2e8f0;font-family:system-ui,sans-serif;max-width:800px;margin:0 auto;'>
        <div style='background:#1a1a2e;border:1px solid #ff3d8b;border-radius:8px;padding:1.5rem;margin-bottom:1rem;'>
          <h2 style='margin:0 0 0.5rem;color:#ff3d8b;font-size:1.2rem;'>Something went wrong (Promise)</h2>
          <p style='margin:0;color:#c6d2f2;'>Reload to continue; your save is safe.</p>
        </div>
        <details style='background:#0a0d1c;border:1px solid #2a2f52;border-radius:8px;padding:1rem;'>
          <summary style='cursor:pointer;color:#4be3ff;font-weight:bold;padding:0.5rem 0;'>
            Technical Details (click to expand)
          </summary>
          <div style='font-family:monospace;font-size:0.8rem;color:#c6d2f2;white-space:pre-wrap;word-break:break-all;'>
<strong>Message:</strong> ${msg}
<strong>Stack:</strong> ${stack}
          </div>
          <div style='margin-top:1rem;'>
            <button onclick="navigator.clipboard.writeText(\`${msg}\\n${stack}\`);this.textContent='Copied!';setTimeout(()=>this.textContent='Copy to Clipboard',2000)"
              style='background:#4be3ff;color:#05060d;border:none;padding:0.5rem 1rem;border-radius:4px;cursor:pointer;font-family:inherit;'>
              Copy to Clipboard
            </button>
          </div>
        </details>
      </div>
    `;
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

ReactDOM.createRoot(document.getElementById('root')).render(
  <App />
)
