import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Footer } from "@/components/Footer";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { Navbar } from "@/components/Navbar";
import { ToastProvider } from "@/components/ui/toast";
import { AuthProvider } from "@/context/AuthContext";
import { ResilienceProvider } from "@/context/ResilienceContext";
import { CaraKerjaPage } from "@/pages/CaraKerjaPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { LaporPage } from "@/pages/LaporPage";
import { LoginPage } from "@/pages/LoginPage";
import { PetaWargaPage } from "@/pages/PetaWargaPage";
import { isFirebaseConfigured } from "@/lib/firebase";

export function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <AuthProvider>
          <ResilienceProvider>
          <div className="flex min-h-screen flex-col bg-[#F6F9FB] text-[#0B3A5B]">
            <Navbar />
            <Routes>
              <Route path="/" element={<LaporPage />} />
              <Route path="/peta" element={<PetaWargaPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route
                path="/pratinjau"
                element={!isFirebaseConfigured() ? <DashboardPage /> : <Navigate to="/login" replace />}
              />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route path="/cara-kerja" element={<CaraKerjaPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <Footer />
          </div>
          </ResilienceProvider>
        </AuthProvider>
      </BrowserRouter>
    </ToastProvider>
  );
}

export default App;
