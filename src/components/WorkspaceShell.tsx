import { useState, ReactNode } from "react";
import {
  FileText,
  LayoutDashboard,
  RotateCcw,
  Sparkles,
  Home,
} from "lucide-react";
import { DEMO_SELLER } from "../data/demoTransactions";
import { AppView } from "../types/transaction";
import { EriTrailWordmark } from "./BrandMark";

interface WorkspaceShellProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onResetDemo: () => void;
  children: ReactNode;
}

export function WorkspaceShell({
  activeView,
  onNavigate,
  onResetDemo,
  children,
}: WorkspaceShellProps) {
  const [avatarLoaded, setAvatarLoaded] = useState(true);
  const [justReset, setJustReset] = useState(false);

  const handleReset = () => {
    onResetDemo();
    setJustReset(true);
    window.setTimeout(() => setJustReset(false), 2000);
  };

  const navItems: { id: AppView; label: string; icon: typeof LayoutDashboard }[] = [
    { id: "dashboard", label: "Overview", icon: LayoutDashboard },
    { id: "assistant", label: "AI Order Assistant", icon: Sparkles },
    { id: "transactions", label: "Transactions", icon: FileText },
  ];

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#121815]">
      {/* 3-Zone Top Bar */}
      <header className="no-print sticky top-0 z-30 border-b border-[#E3E0D6] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Left: Brand + Seller Identity */}
          <div className="flex items-center gap-4 min-w-0">
            <EriTrailWordmark onClick={() => onNavigate("landing")} />
            <div className="hidden h-5 w-px bg-[#E3E0D6] md:block" />
            <div className="hidden items-center gap-2.5 md:flex min-w-0">
              <div className="h-7 w-7 shrink-0 overflow-hidden rounded-full border border-[#E3E0D6] bg-[#E7F0EC]">
                {avatarLoaded ? (
                  <img
                    src="/src/assets/images/seller_avatar_zuri_1797599704771.jpg"
                    alt={DEMO_SELLER.ownerName}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarLoaded(false)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[11px] font-semibold text-[#0E3B2C]">
                    TA
                  </div>
                )}
              </div>
              <div className="truncate">
                <p className="truncate text-xs font-semibold text-[#121815]">
                  {DEMO_SELLER.businessName}
                </p>
                <p className="truncate font-mono text-[11px] text-[#525E58]">
                  {DEMO_SELLER.merchantId}
                </p>
              </div>
            </div>
          </div>

          {/* Center: Workspace Nav */}
          <nav className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                activeView === item.id ||
                (item.id === "transactions" && activeView === "transaction");
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? "bg-[#E7F0EC] font-semibold text-[#0E3B2C]"
                      : "text-[#525E58] hover:bg-[#F3F1EA] hover:text-[#121815]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right: Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleReset}
              title="Restore initial demo transactions"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E3E0D6] bg-white px-3 py-1.5 text-xs font-medium text-[#525E58] transition-colors hover:bg-[#F3F1EA] hover:text-[#0E3B2C]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {justReset ? "Demo Reset" : "Reset Demo"}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate("landing")}
              title="Back to landing page"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E3E0D6] bg-white px-3 py-1.5 text-xs font-medium text-[#525E58] transition-colors hover:bg-[#F3F1EA] hover:text-[#0E3B2C]"
            >
              <Home className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Home</span>
            </button>
          </div>
        </div>

        {/* Mobile Nav Row */}
        <div className="flex items-center gap-1 overflow-x-auto border-t border-[#F0EDE4] px-4 py-2 md:hidden">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              activeView === item.id ||
              (item.id === "transactions" && activeView === "transaction");
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                  isActive
                    ? "bg-[#E7F0EC] font-semibold text-[#0E3B2C]"
                    : "text-[#525E58]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {children}
      </main>
    </div>
  );
}
