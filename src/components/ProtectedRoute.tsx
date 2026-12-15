import { Navigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isOfficer, isLoading } = useAuth();

  if (isLoading) {
    return (
      <main className="flex flex-1 items-center justify-center p-8" role="status">
        Memeriksa akses petugas…
      </main>
    );
  }
  if (!isOfficer) return <Navigate to="/login" replace />;
  return children;
}
