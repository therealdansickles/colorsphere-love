import { useLocation, useNavigate } from "react-router-dom";
import { useEffect } from "react";

const NotFound = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname
    );
  }, [location.pathname]);

  return (
    <div className="h-[calc(100vh-8rem)] flex items-center justify-center">
      <div className="glass-panel p-12 rounded-3xl text-center space-y-4">
        <h1 className="text-6xl font-bold mono-label">404</h1>
        <p className="text-xl text-gray-400">Oops! Page not found</p>
        <button
          onClick={() => navigate('/')}
          className="px-6 py-3 bg-white text-black font-bold rounded-full hover:scale-105 transition-all mt-4"
        >
          Return to Home
        </button>
      </div>
    </div>
  );
};

export default NotFound;
