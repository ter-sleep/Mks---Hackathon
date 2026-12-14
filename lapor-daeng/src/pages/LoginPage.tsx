import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { isFirebaseConfigured } from "@/lib/firebase";

export function LoginPage() {
  const { user, isOfficer, isLoading, error, signIn } = useAuth();
  const [isSigningIn, setIsSigningIn] = useState(false);

  if (isOfficer) return <Navigate to="/dashboard" replace />;

  const handleSignIn = async () => {
    setIsSigningIn(true);
    try {
      await signIn();
    } catch {
      // The authentication provider displays the specific error.
    } finally {
      setIsSigningIn(false);
    }
  };

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 items-center px-4 py-12">
      <section className="w-full space-y-4 rounded-2xl border-2 border-[#0B3A5B] bg-white p-6 shadow-md">
        <h1 className="font-serif text-2xl font-extrabold">Masuk Petugas</h1>
        <p className="text-sm text-[#5B6B7B]">
          Akses dashboard memerlukan akun Google yang telah diberikan peran
          petugas di Firebase.
        </p>
        {!isFirebaseConfigured() && (
          <div role="status" className="space-y-2 rounded-xl bg-[#FEF6E0] p-3 text-sm text-[#7D5600]">
            <p>Login Firebase belum dikonfigurasi. Isi `.env.local` sesuai
              `.env.example` untuk mengaktifkan akses petugas.</p>
            <Link to="/pratinjau" className="font-bold underline">
              Buka pratinjau data SIMULASI
            </Link>
            <p>Pratinjau hanya tersedia tanpa Firebase dan tidak menyimpan laporan secara permanen.</p>
          </div>
        )}
        {user && !isOfficer && !isLoading && (
          <p role="status" className="rounded-xl bg-[#FEF6E0] p-3 text-sm text-[#7D5600]">
            Akun Anda belum mendapat peran petugas. Minta administrator
            menambahkan peran petugas di Firebase sebelum membuka dashboard.
          </p>
        )}
        {error && <p role="alert" className="rounded-xl bg-[#FDECEA] p-3 text-sm text-[#96281B]">{error}</p>}
        <Button
          className="w-full"
          disabled={!isFirebaseConfigured() || isLoading || isSigningIn}
          onClick={handleSignIn}
        >
          {isSigningIn ? "Membuka Google…" : "Masuk dengan Google"}
        </Button>
      </section>
    </main>
  );
}
