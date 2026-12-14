import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { ToastProvider } from "@/components/ui/toast";
import { ResilienceProvider } from "@/context/ResilienceContext";
import { CaraKerjaPage } from "@/pages/CaraKerjaPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { LaporPage } from "@/pages/LaporPage";

export function App() {
  return (
    <ToastProvider>
      <ResilienceProvider>
        <BrowserRouter>
          <div className="flex min-h-screen flex-col bg-[#F6F9FB] text-[#0B3A5B]">
            <Navbar />
            <Routes>
              <Route path="/" element={<LaporPage />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/cara-kerja" element={<CaraKerjaPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <Footer />
          </div>
        </BrowserRouter>
      </ResilienceProvider>
    </ToastProvider>
  );
}

export default App;
