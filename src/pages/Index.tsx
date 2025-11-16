import React, { useEffect } from "react";

const Index = () => {
  useEffect(() => {
    console.log('[Index] Mounted');
  }, []);
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'magenta' }}>
      <h1 style={{ color: 'black', fontSize: 48 }}>DEBUG: Index mounted</h1>
    </div>
  );
};

export default Index;
