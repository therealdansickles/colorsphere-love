import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'

// BootShield: Detect mount failures and show fallback
console.log('[BootShield] Script executing');
(window as any).__APP_MOUNTED = false;

setTimeout(() => {
  if (!(window as any).__APP_MOUNTED) {
    console.warn('[BootShield] React did not mount within 1500ms');
    const el = document.getElementById('root');
    if (el) {
      el.innerHTML = '<div style="color:#0ff;padding:24px;font-family:monospace;">⚠️ Booting… If this persists, check console for errors.</div>';
    }
  }
}, 1500);

const rootEl = document.getElementById('root');
console.log('[BootShield] Root element:', rootEl);

if (rootEl) {
  try {
    createRoot(rootEl).render(<App />);
    (window as any).__APP_MOUNTED = true;
    console.log('[BootShield] React mounted successfully');
  } catch (e) {
    console.error('[BootShield] Mount error', e);
    const el = document.getElementById('root');
    if (el) el.innerHTML = '<div style="color:#0ff;padding:24px;font-family:monospace;">Mount error. Check console.</div>';
  }
} else {
  console.error('[BootShield] Root element not found!');
}

