import React from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { AppErrorBoundary } from "./components/AppErrorBoundary";
import { WagmiProvider } from 'wagmi';
import { wagmiConfig } from './lib/web3/wagmi-config';
import { PrivyProvider } from '@privy-io/react-auth';
import { privyConfig } from './lib/web3/privy-config';
import Index from './pages/Index';

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 60 * 1000 } },
});

const App = () => (
  <AppErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <div style={{ padding: 12, color: '#0ff' }}>Provider baseline mounted</div>
          <PrivyProvider appId={privyConfig.appId} config={privyConfig.config}>
            <WagmiProvider config={wagmiConfig}>
              <BrowserRouter>
                <Routes>
                  <Route path="/" element={<Index />} />
                </Routes>
              </BrowserRouter>
            </WagmiProvider>
          </PrivyProvider>
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  </AppErrorBoundary>
);

export default App;
