import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'

console.log('[main.tsx] Script executing');
alert('[main.tsx] About to mount React');

const rootEl = document.getElementById("root");
console.log('[main.tsx] Root element:', rootEl);

if (rootEl) {
  createRoot(rootEl).render(<App />);
  console.log('[main.tsx] React mounted');
} else {
  console.error('[main.tsx] Root element not found!');
  alert('ERROR: Root element not found!');
}

