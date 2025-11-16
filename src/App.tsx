import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

const App = () => {
  console.log('[App] Minimal render test');
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={
          <div className="min-h-screen flex items-center justify-center bg-black">
            <h1 className="text-4xl font-bold text-white">App Renders</h1>
          </div>
        } />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
