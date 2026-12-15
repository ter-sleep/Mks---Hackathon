import { Badge } from "@/components/ui/badge";
import { isFirebaseConfigured } from "@/lib/firebase";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-[#0B3A5B]/20 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-4 text-center text-xs text-[#5B6B7B] sm:flex-row sm:px-6 sm:text-left">
        <p className="font-semibold text-[#0B3A5B]">
          Lapor Daeng | Makassar Hackathon 2026
        </p>
        <div className="flex items-center gap-2">
          <Badge variant={isFirebaseConfigured() ? "teal" : "simulasi"}>
            {isFirebaseConfigured() ? "Data Warga" : "Data SIMULASI"}
          </Badge>
          <span>Lapisan triase layanan publik Kota Makassar</span>
        </div>
      </div>
    </footer>
  );
}
