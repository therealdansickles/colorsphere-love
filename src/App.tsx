import React from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { AppErrorBoundary } from "./components/AppErrorBoundary";
import { PrivyProvider } from '@privy-io/react-auth';
import { WagmiProvider } from '@privy-io/wagmi';
import { privyConfig } from './lib/web3/privy-config';
import { wagmiConfig } from './lib/web3/wagmi-config';
import { ParticleProvider } from './contexts/ParticleContext';
import PersistentCanvas from './components/Canvas/PersistentCanvas';
import Index from './pages/Index';
import SoulboundMint from './pages/SoulboundMint';
import MintLab from './pages/MintLab';
import MyPhrases from './pages/MyPhrases';
import Explore from './pages/Explore';
import Foundry from './pages/Foundry';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import Smoke from './pages/Smoke';
import NotFound from './pages/NotFound';
import AdminRoute from './components/AdminRoute';
import ProtectedRoute from './components/ProtectedRoute';
import GlobalLayout from './components/Layout/GlobalLayout';

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 60 * 1000 } },
});

const App = () => (
  <AppErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <PrivyProvider appId={privyConfig.appId} config={privyConfig.config}>
        <WagmiProvider config={wagmiConfig}>
          <ParticleProvider>
            <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
              <TooltipProvider>
                <Toaster />
                <Sonner />
                <BrowserRouter>
                  {/* Global Persistent Canvas - Never unmounts, must be inside Router for useLocation */}
                  <PersistentCanvas />
                  <Routes>
                    {/* Main app routes wrapped in GlobalLayout */}
                    <Route element={<GlobalLayout />}>
                      {/* Public routes */}
                      <Route path="/" element={<Index />} />
                      <Route path="/soulbound" element={<SoulboundMint />} />
                      <Route path="/explore" element={<Explore />} />
                      <Route path="/smoke" element={<Smoke />} />
                      <Route path="*" element={<NotFound />} />

                      {/* Protected routes - require Soulbound token */}
                      <Route path="/colorlab" element={
                        <ProtectedRoute requireSoulbound>
                          <MintLab />
                        </ProtectedRoute>
                      } />
                      <Route path="/my-phrases" element={
                        <ProtectedRoute requireSoulbound>
                          <MyPhrases />
                        </ProtectedRoute>
                      } />
                      <Route path="/foundry" element={
                        <ProtectedRoute requireSoulbound>
                          <Foundry />
                        </ProtectedRoute>
                      } />
                    </Route>

                    {/* Admin routes without GlobalLayout */}
                    <Route path="/admin/login" element={<AdminLogin />} />
                    <Route path="/admin/dashboard" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
                  </Routes>
                </BrowserRouter>
              </TooltipProvider>
            </ThemeProvider>
          </ParticleProvider>
        </WagmiProvider>
      </PrivyProvider>
    </QueryClientProvider>
  </AppErrorBoundary>
);

export default App;
