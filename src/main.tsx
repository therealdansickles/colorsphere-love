import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'

// BootShield: Detect mount failures and show fallback
(window as any).__APP_MOUNTED = false;

setTimeout(() => {
  if (!(window as any).__APP_MOUNTED) {
    const el = document.getElementById('root');
    if (el) {
      el.innerHTML = '<div style="color:#0ff;padding:24px;font-family:monospace;">⚠️ Booting… If this persists, check console for errors.</div>';
    }
  }
}, 1500);

const rootEl = document.getElementById('root');

if (rootEl) {
  try {
    createRoot(rootEl).render(<App />);
    (window as any).__APP_MOUNTED = true;
  } catch (e) {
    console.error('[BootShield] Mount error', e);
    const el = document.getElementById('root');
    if (el) el.innerHTML = '<div style="color:#0ff;padding:24px;font-family:monospace;">Mount error. Check console.</div>';
  }
} else {
  console.error('[BootShield] Root element not found!');
}

