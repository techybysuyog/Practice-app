import {
  LayoutDashboard,
  TrendingUp,
  Receipt,
  Wheat,
  Settings,
  LogOut,
  X,
} from 'lucide-react';
import type { AppView } from '../types/bakery';

interface SidebarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  bakeryName: string;
  userEmail: string | null;
  lowStockCount: number;
  onSignOut: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: AppView; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { id: 'income', label: 'Income & Sales', icon: TrendingUp },
  { id: 'expenses', label: 'Expenses', icon: Receipt },
  { id: 'ingredients', label: 'Ingredient Costs', icon: Wheat },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({
  activeView,
  onSelectView,
  bakeryName,
  userEmail,
  lowStockCount,
  onSignOut,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  function handleNav(view: AppView) {
    onSelectView(view);
    onCloseMobile();
  }

  const content = (
    <div className="flex h-full flex-col justify-between bg-[#14231F] text-[#E6ECE9]">
      <div>
        <div className="h-16 px-6 flex items-center justify-between border-b border-white/10">
          <button
            type="button"
            onClick={() => handleNav('dashboard')}
            className="font-display text-lg font-semibold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93C] rounded"
          >
            Crumb &amp; Ledger
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden p-2 text-[#A7B7B0] hover:text-white rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="p-3 space-y-1" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full h-10 px-3 flex items-center justify-between rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93C] ${
                  active
                    ? 'bg-[#223B34] text-white'
                    : 'text-[#B5C4BE] hover:bg-white/6 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-[#E5A93C]' : 'text-[#8FA39B]'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'ingredients' && lowStockCount > 0 && (
                  <span className="font-mono text-xs tabular-nums text-[#F2BD5B]">
                    {lowStockCount} low
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-white/10">
        <div className="px-2 mb-3">
          <p className="text-sm font-medium text-white truncate">{bakeryName}</p>
          {userEmail && <p className="text-xs text-[#9BB0A7] truncate mt-0.5">{userEmail}</p>}
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="w-full h-10 px-3 flex items-center gap-2.5 text-sm font-medium text-[#B5C4BE] hover:text-white hover:bg-white/6 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93C]"
        >
          <LogOut className="w-4 h-4 shrink-0 text-[#8FA39B]" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed rail */}
      <aside className="hidden lg:block w-60 shrink-0 fixed inset-y-0 left-0 z-30">
        {content}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[82vw] h-full">{content}</aside>
        </div>
      )}
    </>
  );
}
