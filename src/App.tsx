import React from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { PrivyProvider } from '@privy-io/react-auth';
import { WagmiProvider } from 'wagmi';
import { privyConfig } from './lib/web3/privy-config';
import { wagmiConfig } from './lib/web3/wagmi-config';
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import MyPhrases from "./pages/MyPhrases";
import AdminRoute from "./components/AdminRoute";
import { AppErrorBoundary } from "./components/AppErrorBoundary";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,
    },
  },
});

console.log('[App] rendering');
const App = () => (
  <AppErrorBoundary>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<div className="p-8 text-foreground">Route OK</div>} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  </AppErrorBoundary>
);

export default App;
