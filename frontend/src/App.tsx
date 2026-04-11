import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { AppProvider } from "./context/AppContext";
import AppContent from "./components/classroom/AppContent";
import Auth from "./pages/Auth";
import { Toaster } from "./components/ui/sonner";
import { useEffect } from "react";

// These components MUST be rendered inside AuthProvider
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, isLoading } = useAuth();
  
  if (isLoading) {
    return null; // Or a loading spinner
  }

  if (!isAuthenticated) {
    return <Navigate to="/auth" replace />;
  }
  
  return <>{children}</>;
};

const AuthRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, isLoading } = useAuth();
  
  if (isLoading) {
    return null;
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }
  
  return <>{children}</>;
};

// AppRoutes is rendered inside AuthProvider in the App component
function AppRoutes() {
  return (
    <Routes>
      <Route 
        path="/auth" 
        element={
          <AuthRoute>
            <Auth />
          </AuthRoute>
        } 
      />
      <Route 
        path="/*" 
        element={
          <ProtectedRoute>
            <AppProvider>
              <AppContent />
            </AppProvider>
          </ProtectedRoute>
        } 
      />
    </Routes>
  );
}

function App() {
  // Global theme initialization - ensures even the login page is dark/styled correctly
  useEffect(() => {
    const mode = localStorage.getItem("theme-mode") || "dark";
    const palette = localStorage.getItem("theme-palette") || "bloodmoon";
    document.documentElement.setAttribute("data-mode", mode);
    document.documentElement.setAttribute("data-palette", palette);
    
    // Ensure "dark" is explicitly set in localStorage for first-time users
    if (!localStorage.getItem("theme-mode")) {
      localStorage.setItem("theme-mode", "dark");
    }
  }, []);

  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider>
        <AppRoutes />
        <Toaster position="top-right" />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;

