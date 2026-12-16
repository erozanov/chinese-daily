import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.tsx';
import { LangProvider } from './i18n.tsx';
import './index.css';

// Diagnostic trap: surface fatal errors on the page (kept lightweight)
if (import.meta.env.VITE_DEMO === '1') {
  const showErr = (msg: string) => {
    document.title = 'ERR ' + msg.slice(0, 100);
    const pre = document.createElement('pre');
    pre.style.cssText = 'position:fixed;left:8px;bottom:8px;max-width:60%;max-height:40%;overflow:auto;background:#fff;color:#900;padding:10px;font:11px monospace;z-index:99999;white-space:pre-wrap;border:1px solid #ccc;border-radius:8px;';
    pre.textContent = msg.slice(0, 3000);
    document.body.appendChild(pre);
  };
  window.addEventListener('error', (e) => showErr(String(e.error?.stack ?? e.message ?? e)));
  window.addEventListener('unhandledrejection', (e) => showErr(String((e.reason as Error)?.stack ?? e.reason)));
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <LangProvider>
      <App />
    </LangProvider>
  </React.StrictMode>
);
