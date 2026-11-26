// Install a global error handler so unexpected failures show a friendly message
// instead of a blank screen, and so the console names the file/function involved.
window.addEventListener("error", (event) => {
  // Log the full error with its source location for debugging.
  console.error("[main.jsx] Uncaught error:", event.error || event.message, "at", event.filename, event.lineno);
  // Show a friendly fallback message to the player.
  const root = document.getElementById("root");
  if (root && !root.dataset.errorShown) {
    root.dataset.errorShown = "1";
    root.innerHTML = "<div style='padding:2rem;color:#e2e8f0;font-family:sans-serif'>Something went wrong. Reload to continue; your save is safe.</div>";
  }
});

import React from 'react'
import ReactDOM from 'react-dom/client'
import App from '@/App.jsx'
import '@/index.css'
import '@/eclipse-console.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <App />
)
