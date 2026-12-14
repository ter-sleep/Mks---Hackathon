import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Menu, ShieldCheck, UserCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";

const NAV_ITEMS = [
  { to: "/", label: "Lapor" },
  { to: "/dashboard", label: "Dashboard Petugas" },
  { to: "/cara-kerja", label: "Cara Kerja" },
];

export function Navbar() {
  const navigate = useNavigate();
  const { user, isOfficer, logOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b-2 border-[#0B3A5B] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <Link
            to="/"
            className="flex items-center gap-2.5 text-[#0B3A5B] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1A8A7E] rounded-lg"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B3A5B] text-white shadow-xs">
              <ShieldCheck className="h-5 w-5 text-[#1A8A7E]" />
            </span>
            <span className="font-serif text-lg font-extrabold tracking-tight sm:text-xl">
              Lapor Daeng
            </span>
          </Link>
          <Badge variant="simulasi" className="hidden sm:inline-flex">
            Data SIMULASI
          </Badge>
        </div>

        {/* Desktop navigation */}
        <nav
          aria-label="Navigasi utama"
          className="hidden items-center gap-1 md:flex"
        >
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                cn(
                  "rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors",
                  isActive
                    ? "bg-[#EEF3F6] text-[#0B3A5B] ring-1 ring-[#0B3A5B]/25"
                    : "text-[#5B6B7B] hover:bg-[#EEF3F6]/70 hover:text-[#0B3A5B]"
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="navy"
            onClick={() => {
              if (isOfficer) void logOut();
              else navigate("/login");
            }}
            className="hidden sm:inline-flex"
          >
            {isOfficer ? <X className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
            {isOfficer ? "Keluar" : "Masuk Petugas"}
          </Button>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex items-center justify-center rounded-lg border border-[#0B3A5B]/30 p-2 text-[#0B3A5B] hover:bg-[#EEF3F6] md:hidden"
            aria-label={mobileOpen ? "Tutup menu" : "Buka menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile drawer menu */}
      {mobileOpen && (
        <div className="border-t border-[#0B3A5B]/15 bg-white px-4 py-3 md:hidden">
          <div className="mb-2 flex items-center justify-between">
            <Badge variant="simulasi">Data SIMULASI</Badge>
          </div>
          <nav className="flex flex-col gap-1" aria-label="Menu seluler">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  cn(
                    "rounded-lg px-3 py-2.5 text-sm font-semibold",
                    isActive
                      ? "bg-[#EEF3F6] text-[#0B3A5B]"
                      : "text-[#5B6B7B] hover:bg-[#EEF3F6]"
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
            <Button
              size="sm"
              variant="navy"
              className="mt-2 w-full justify-center"
              onClick={() => {
                setMobileOpen(false);
                navigate(isOfficer ? "/dashboard" : "/login");
              }}
            >
              <UserCheck className="h-4 w-4" />
              {isOfficer ? "Dashboard Petugas" : "Masuk Petugas"}
            </Button>
            {user && (
              <Button
                size="sm"
                variant="outline"
                className="mt-2 w-full justify-center"
                onClick={() => {
                  setMobileOpen(false);
                  void logOut();
                }}
              >
                Keluar
              </Button>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
