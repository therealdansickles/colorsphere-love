import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

const App = () => {
  console.log('[App] Minimal isolate render');
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            <div style={{
              minHeight: '100vh',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: '#0b0b0b',
              color: '#00FF88',
              fontFamily: 'system-ui, sans-serif'
            }}>
              <h1 style={{ fontSize: 32 }}>App renders (isolation test)</h1>
            </div>
          }
        />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
