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
import MintLab from './pages/MintLab';

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 60 * 1000 } },
});

const App = () => (
  <AppErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <PrivyProvider appId={privyConfig.appId} config={privyConfig.config}>
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <WagmiProvider config={wagmiConfig}>
              <BrowserRouter>
                <Routes>
                  <Route path="/" element={<Index />} />
                  <Route path="/mint" element={<MintLab />} />
                </Routes>
              </BrowserRouter>
            </WagmiProvider>
          </TooltipProvider>
        </ThemeProvider>
      </PrivyProvider>
    </QueryClientProvider>
  </AppErrorBoundary>
);

export default App;
