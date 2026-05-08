import { useQuery } from "@tanstack/react-query";
import { LayoutDashboard, LogOut, Settings } from "lucide-react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";

import { api } from "@/lib/api";

import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth";

const navItems = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/settings", label: "Settings", icon: Settings }
];

export function AppShell() {
  const navigate = useNavigate();
  const logout = useAuthStore((state) => state.logout);
  const user = useAuthStore((state) => state.user);

  const statsQuery = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: api.stats,
    refetchInterval: 5000,
    enabled: !!user,
  });
  const isProcessing = (statsQuery.data?.processing_claims ?? 0) > 0;

  return (
    <div className="flex min-h-screen bg-background text-foreground selection:bg-zinc-800">
      {/* Desktop Vertical Command Strip */}
      <aside className="hidden md:flex fixed top-0 left-0 z-40 h-screen w-16 flex-col items-center justify-between border-r border-zinc-800 bg-[#09090b] py-6">
        <div className="flex flex-col items-center w-full gap-8">
          {/* System Status / Identity (No Logo) */}
          <div className="relative flex h-8 w-8 items-center justify-center border border-zinc-800 bg-zinc-900">
            {isProcessing ? (
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500"></span>
              </span>
            ) : (
              <span className="h-2 w-2 bg-zinc-700"></span>
            )}
          </div>

          {/* Navigation Links */}
          <nav className="flex flex-col items-center gap-4 w-full px-2">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                title={item.label}
                className={({ isActive }) =>
                  cn(
                    "flex h-10 w-10 items-center justify-center transition-colors border border-transparent",
                    isActive 
                      ? "text-zinc-100 bg-zinc-900/80 border-zinc-800" 
                      : "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900/50 hover:border-zinc-800"
                  )
                }
              >
                <item.icon className="h-4 w-4" />
              </NavLink>
            ))}
          </nav>
        </div>

        {/* User / Bottom Actions */}
        <div className="flex flex-col items-center w-full gap-4 px-2">
          {user && (
            <div className="flex h-10 w-10 items-center justify-center bg-zinc-950 border border-zinc-800 text-[10px] font-mono text-zinc-500 uppercase cursor-help" title={user.company_name || "Unassigned"}>
              {user.company_name ? user.company_name.substring(0, 2) : "NA"}
            </div>
          )}
          <button
            type="button"
            aria-label="Log out"
            title="Log out"
            className="flex h-10 w-10 items-center justify-center text-zinc-500 transition-colors hover:text-zinc-300 hover:bg-zinc-900/50 hover:border-zinc-800 border border-transparent"
            onClick={() => {
              logout();
              navigate("/login");
            }}
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 md:ml-16">
        <div className="mx-auto max-w-7xl px-4 py-8 md:px-8 lg:px-12 pb-24 md:pb-8">
          <Outlet />
        </div>
      </main>

      {/* Mobile Bottom Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-zinc-800 bg-zinc-950/90 backdrop-blur-md md:hidden">
        <div className="grid grid-cols-2">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  "flex h-14 flex-col items-center justify-center gap-1 text-[10px] uppercase tracking-widest font-mono transition-colors",
                  isActive ? "text-zinc-100 bg-zinc-900/50" : "text-zinc-500 hover:text-zinc-300"
                )
              }
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}

