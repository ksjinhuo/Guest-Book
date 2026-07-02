import React, { useEffect, useState } from 'react';
import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/contexts/ThemeContext";
import LiquidBackground from "@/components/LiquidBackground";
import LoginModal from "@/components/LoginModal";
import NotFound from "@/pages/not-found";

import Home from "@/pages/home";
import Code from "@/pages/code";
import Entry from "@/pages/entry";
import View from "@/pages/view";
import Gallery from "@/pages/gallery";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/code/:code" component={Code} />
      <Route path="/entry/:code" component={Entry} />
      <Route path="/view/:code" component={View} />
      <Route path="/gallery" component={Gallery} />
      <Route component={NotFound} />
    </Switch>
  );
}

function AppInner() {
  const [showLoginModal, setShowLoginModal] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem('_ft')) {
      const t = setTimeout(() => setShowLoginModal(true), 700);
      return () => clearTimeout(t);
    }
  }, []);

  return (
    <>
      <LiquidBackground />
      <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
        <Router />
      </WouterRouter>
      <Toaster />
      {showLoginModal && (
        <LoginModal
          onClose={() => setShowLoginModal(false)}
          onLogin={() => setShowLoginModal(false)}
        />
      )}
    </>
  );
}

function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <AppInner />
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
