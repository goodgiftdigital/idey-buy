import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import SplashScreen from "@/components/SplashScreen";
import InstallPrompt from "@/components/InstallPrompt";
import LandingPage from "./pages/LandingPage";
import HomePage from "./pages/HomePage";
import Auth from "./pages/Auth";
import ChatList from "./pages/ChatList";
import ChatRoom from "./pages/ChatRoom";
import WalletPage from "./pages/WalletPage";
import ProfilePage from "./pages/ProfilePage";
import Notifications from "./pages/Notifications";
import AdminDashboard from "./pages/AdminDashboard";
import WhatsAppToolsPage from "./pages/WhatsAppToolsPage";
import CreateAdPage from "./pages/CreateAdPage";
import PromoterMarketplace from "./pages/PromoterMarketplace";
import PromoterProfile from "./pages/PromoterProfile";
import PromoterDashboard from "./pages/PromoterDashboard";
import PromoterApply from "./pages/PromoterApply";
import PromoterSubscription from "./pages/PromoterSubscription";
import BookingPage from "./pages/BookingPage";
import BookingsPage from "./pages/BookingsPage";
import TemplatesPage from "./pages/TemplatesPage";
import AdminUserDetail from "./pages/AdminUserDetail";
import AdminPromoterDetail from "./pages/AdminPromoterDetail";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
        <ThemeProvider>
          <SplashScreen />
          <InstallPrompt />
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/home" element={<HomePage />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/chat" element={<ChatList />} />
            <Route path="/chat/:id" element={<ChatRoom />} />
            <Route path="/wallet" element={<WalletPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/explore" element={<PromoterMarketplace />} />
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/user/:id" element={<AdminUserDetail />} />
            <Route path="/admin/promoter/:id" element={<AdminPromoterDetail />} />
            <Route path="/tools" element={<WhatsAppToolsPage />} />
            <Route path="/create-ad" element={<CreateAdPage />} />
            <Route path="/promoters" element={<PromoterMarketplace />} />
            <Route path="/promoter/:id" element={<PromoterProfile />} />
            <Route path="/promoter/dashboard" element={<PromoterDashboard />} />
            <Route path="/promoter/apply" element={<PromoterApply />} />
            <Route path="/promoter/subscription" element={<PromoterSubscription />} />
            <Route path="/book/:groupId" element={<BookingPage />} />
            <Route path="/bookings" element={<BookingsPage />} />
            <Route path="/templates" element={<TemplatesPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </ThemeProvider>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
