import { useState, useCallback } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { HelmetProvider } from "react-helmet-async";
import SplashScreen from "@/components/SplashScreen";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import PasswordRecovery from "./pages/PasswordRecovery";
import Dashboard from "./pages/Dashboard";
import CreateReport from "./pages/CreateReport";
import Generate from "./pages/Generate";
import GenerateChooser from "./pages/GenerateChooser";
import MyReports from "./pages/MyReports";
import Refer from "./pages/Refer";
import Terms from "./pages/Terms";
import Privacy from "./pages/Privacy";
import Refund from "./pages/Refund";
import Admin from "./pages/Admin";
import Blog from "./pages/Blog";
import BlogPost from "./pages/BlogPost";
import NotFound from "./pages/NotFound";
import Products from "./pages/Products";
import ProductDetail from "./pages/ProductDetail";
import MyPurchases from "./pages/MyPurchases";
import AIModule from "./pages/AIModule";
import AIReportGenerator from "./pages/AIReportGenerator";
import AIMockInterview from "./pages/AIMockInterview";

const queryClient = new QueryClient();

const App = () => {
  const [showSplash, setShowSplash] = useState(true);
  const handleSplashComplete = useCallback(() => setShowSplash(false), []);

  return (
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            {showSplash && <SplashScreen onComplete={handleSplashComplete} />}
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/home" element={<Index />} />
                <Route path="/auth" element={<Auth />} />
                <Route path="/forgot-password" element={<PasswordRecovery />} />
                <Route path="/reset-password" element={<PasswordRecovery reset />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/create-report" element={<CreateReport />} />
                <Route path="/generate" element={<GenerateChooser />} />
                <Route path="/generate/internship" element={<Generate kind="internship" />} />
                <Route path="/generate/project" element={<Generate kind="project" />} />
                <Route path="/generate/thesis" element={<Generate kind="thesis" />} />
                <Route path="/my-reports" element={<MyReports />} />
                <Route path="/refer" element={<Refer />} />
                <Route path="/terms" element={<Terms />} />
                <Route path="/privacy" element={<Privacy />} />
                <Route path="/refund" element={<Refund />} />
                <Route path="/admin" element={<Admin />} />
                <Route path="/blog" element={<Blog />} />
                <Route path="/blog/:slug" element={<BlogPost />} />
                <Route path="/products" element={<Products />} />
                <Route path="/products/:slug" element={<ProductDetail />} />
                <Route path="/my-purchases" element={<MyPurchases />} />
                <Route path="/ai" element={<AIModule />} />
                <Route path="/ai/report-generator" element={<AIReportGenerator />} />
                <Route path="/ai/mock-interview" element={<AIMockInterview />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </BrowserRouter>
          </TooltipProvider>
        </AuthProvider>
      </QueryClientProvider>
    </HelmetProvider>
  );
};

export default App;
