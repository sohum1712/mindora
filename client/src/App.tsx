import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route, Outlet, Navigate } from "react-router-dom";
import { TavusProvider } from "./contexts/TavusContext";
import Navigation from "./components/Navigation";
import Landing from "./pages/Landing";
import ChatWidget from "./components/ChatWidget";
import RequireAuth from "./components/RequireAuth";
import PrefsSync from "./components/PrefsSync";



// Route-level code splitting: each page is downloaded the first time it is visited.
const Session = lazy(() => import("./pages/Session"));
const Feedback = lazy(() => import("./pages/Feedback"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Profile = lazy(() => import("./pages/Profile"));
const Settings = lazy(() => import("./pages/Settings"));
const Login = lazy(() => import("./pages/Login"));
const StudentLogin = lazy(() => import("./pages/StudentLogin"));
const CounsellorLogin = lazy(() => import("./pages/CounsellorLogin"));
const Roll = lazy(() => import("./pages/Roll"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Signup = lazy(() => import("./pages/Signup"));
const CounsellorSignup = lazy(() => import("./pages/CounsellorSignup"));
const StudentSignup = lazy(() => import("./pages/StudentSignup"));
const Resources = lazy(() => import("./pages/Resources"));
const Community = lazy(() => import("./pages/Community"));
const Chats = lazy(() => import("./pages/Chats"));
const CounsellorBookings = lazy(() => import("./pages/CounsellorBookings"));
const StudentSessions = lazy(() => import("./pages/StudentSessions"));
const FeedbackAnalytics = lazy(() => import("./pages/FeedbackAnalytics"));
const CallRoom = lazy(() => import("./pages/CallRoom"));

const PageFallback = () => (
  <div className="grid min-h-screen place-items-center bg-[#EBE8FF]" role="status" aria-label="Loading">
    <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#7C5CFC] border-t-transparent" />
  </div>
);

const queryClient = new QueryClient();

// ✅ Layout with Navigation
const MainLayout = () => (
  <div className="min-h-screen">
    <Navigation />
    <div className="h-16" /> {/* Spacer to prevent content from being hidden behind fixed navbar */}
    <Outlet />
  </div>
);

// ✅ Layout without Navigation
const AuthLayout = () => (
  <div className="min-h-screen">
    <Outlet />
  </div>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <TavusProvider>
          <Suspense fallback={<PageFallback />}>
          <Routes>
            {/* Public landing with navbar */}
            <Route element={<MainLayout />}>
              <Route path="/" element={<Landing />} />
            </Route>

            <Route element={<AuthLayout />}>
              {/* Public */}
              <Route path="/login" element={<Login />} />
              <Route path="/login/student" element={<StudentLogin />} />
              <Route path="/login/counsellor" element={<CounsellorLogin />} />
              <Route path="/signup" element={<Signup />} />
              <Route path="/signup/counsellor" element={<CounsellorSignup />} />
              <Route path="/signup/student" element={<StudentSignup />} />
              <Route path="/role" element={<Roll />} />
              <Route path="/feedback" element={<Feedback />} />

              {/* Any signed-in user */}
              <Route element={<RequireAuth />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/community" element={<Community />} />
                <Route path="/chats" element={<Chats />} />
                <Route path="/resources" element={<Resources />} />
                <Route path="/session" element={<Session />} />
                <Route path="/call/:id" element={<CallRoom />} />
              </Route>

              {/* Students only */}
              <Route element={<RequireAuth role="student" />}>
                <Route path="/student/sessions" element={<StudentSessions />} />
                <Route path="/booking" element={<Navigate to="/student/sessions?tab=book" replace />} />
              </Route>

              {/* Counsellors only */}
              <Route element={<RequireAuth role="counsellor" />}>
                <Route path="/sessions" element={<CounsellorBookings />} />
                <Route path="/feedback/analytics" element={<FeedbackAnalytics />} />
              </Route>

              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
          </Suspense>
          <PrefsSync />
          <ChatWidget />
        </TavusProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
