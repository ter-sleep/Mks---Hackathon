import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  type User,
} from "firebase/auth";
import { getFirebaseApp, isFirebaseConfigured } from "@/lib/firebase";

interface AuthContextValue {
  user: User | null;
  isOfficer: boolean;
  isLoading: boolean;
  error: string;
  signIn: () => Promise<void>;
  logOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isOfficer, setIsOfficer] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isFirebaseConfigured()) {
      setIsLoading(false);
      return;
    }

    let active = true;
    let authRevision = 0;
    let unsubscribe: (() => void) | undefined;
    const initializeAuth = async () => {
    try {
      const [authSdk, firestoreSdk] = await Promise.all([
        import("firebase/auth"),
        import("firebase/firestore"),
      ]);
      if (!active) return;
      const auth = authSdk.getAuth(getFirebaseApp());
      unsubscribe = authSdk.onAuthStateChanged(
        auth,
        async (currentUser) => {
          if (!active) return;
          const revision = ++authRevision;
          setUser(currentUser);
          setIsOfficer(false);
          setError("");
          setIsLoading(true);
          if (!currentUser) {
            setIsLoading(false);
            return;
          }
          try {
            const profile = await firestoreSdk.getDoc(
              firestoreSdk.doc(firestoreSdk.getFirestore(auth.app), "users", currentUser.uid)
            );
            if (active && revision === authRevision) {
              setIsOfficer(profile.exists() && profile.data().role === "officer");
            }
          } catch (reason) {
            if (!active || revision !== authRevision) return;
            setError(
              reason instanceof Error
                ? `Tidak dapat memeriksa peran petugas: ${reason.message}`
                : "Tidak dapat memeriksa peran petugas."
            );
          } finally {
            if (active && revision === authRevision) setIsLoading(false);
          }
        },
        (reason) => {
          ++authRevision;
          setUser(null);
          setIsOfficer(false);
          setError(`Autentikasi gagal: ${reason.message}`);
          setIsLoading(false);
        }
      );
    } catch (reason) {
      if (active) {
        setError(reason instanceof Error ? reason.message : "Firebase tidak tersedia.");
        setIsLoading(false);
      }
    }
    };
    void initializeAuth();
    return () => {
      active = false;
      ++authRevision;
      unsubscribe?.();
    };
  }, []);

  const signIn = async () => {
    setError("");
    try {
      const { GoogleAuthProvider, getAuth, signInWithPopup } =
        await import("firebase/auth");
      await signInWithPopup(getAuth(getFirebaseApp()), new GoogleAuthProvider());
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "Terjadi kesalahan.";
      setError(`Gagal masuk dengan Google: ${message}`);
      throw reason;
    }
  };

  const logOut = async () => {
    setError("");
    try {
      const { getAuth, signOut } = await import("firebase/auth");
      await signOut(getAuth(getFirebaseApp()));
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "Terjadi kesalahan.";
      setError(`Gagal keluar: ${message}`);
      throw reason;
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, isOfficer, isLoading, error, signIn, logOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
