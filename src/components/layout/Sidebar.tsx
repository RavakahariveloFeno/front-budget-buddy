import { Fragment, useMemo, useState, type ComponentType, type CSSProperties } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Briefcase,
  TrendingUp,
  TrendingDown,
  Tag,
  PiggyBank,
  CreditCard,
  Wallet,
  ArrowLeftRight,
  Settings,
  Shield,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  BrainCircuit,
} from "lucide-react";
import { getCurrentUser } from "@/api/authApi";
import { useActiveManagedProfile } from "@/hooks/useActiveManagedProfile";
import { useIntelligenceNotifications } from "@/hooks/useIntelligenceNotifications";
import { useActivityFilterStore } from "@/stores/activityFilterStore";
import * as Icons from "lucide-react";
import { useModuleActivities } from "@/hooks/useModuleActivities";
import { useModuleNavigationStore } from "@/stores/moduleNavigationStore";

const superAdminNavItem = { key: "superadmin", to: "/superadmin", icon: Shield, label: "Superadmin" };

const navItems = [
  { key: "dashboard", to: "/", icon: LayoutDashboard, label: "Tableau de bord" },
  { key: "balances", to: "/balances", icon: Wallet, label: "Soldes" },
  { key: "activities", to: "/activities", icon: Briefcase, label: "Activités" },
  { key: "modules", to: "/modules", icon: LayoutGrid, label: "Modules" },
  { key: "incomes", to: "/incomes", icon: TrendingUp, label: "Entrées" },
  { key: "expenses", to: "/expenses", icon: TrendingDown, label: "Sorties" },
  { key: "categories", to: "/categories", icon: Tag, label: "Catégories" },
  { key: "budgets", to: "/budgets", icon: PiggyBank, label: "Budgets" },
  { key: "loans", to: "/loans", icon: CreditCard, label: "Prêts" },
  { key: "investments", to: "/investments", icon: ArrowLeftRight, label: "Investissements" },
  { key: "settings", to: "/settings", icon: Settings, label: "Paramètres" },
];

function DynamicIcon({ name, ...props }: { name: string; size?: number; className?: string; style?: CSSProperties }) {
  const Icon = (Icons as unknown as Record<string, ComponentType<any>>)[name];
  return Icon ? <Icon {...props} /> : <LayoutGrid {...props} />;
}

export default function Sidebar({
  mode = "desktop",
  onNavigate,
}: {
  mode?: "desktop" | "drawer";
  onNavigate?: () => void;
}) {
  const currentUser = getCurrentUser();

  const isManagedProfile = Boolean(currentUser?.profileId);
  const isSuperAdminUser = currentUser?.role === "SUPERADMIN";
  const { data: managedProfile } = useActiveManagedProfile();
  const selectedActivityId = useActivityFilterStore((state) => state.selectedActivityId);
  const [collapsed, setCollapsed] = useState(false);
  // Badges calculés après le chargement de la page (analyses coûteuses côté serveur).
  const intelligenceNotifications = useIntelligenceNotifications({ deferStart: true });
  const intelligenceBadgeCount = intelligenceNotifications.totalUnreadCount;
  const location = useLocation();
  const isDrawer = mode === "drawer";
  const effectiveCollapsed = isDrawer ? false : collapsed;

  // Modules utilisés par au moins une activité du filtre du header (liste unique).
  // Le choix de l'activité se fait ensuite dans la barre en haut du module.
  const { usages: moduleUsages } = useModuleActivities();
  const lastActivityByModule = useModuleNavigationStore((state) => state.lastActivityByModule);

  const canViewIntelligence =
    intelligenceNotifications.enabled &&
    (!isManagedProfile || (managedProfile?.menuAccess ?? []).includes("intelligence"));

  const visibleNavItems = useMemo(() => {
    const baseItems = [...navItems, ...(isSuperAdminUser ? [superAdminNavItem] : [])];
    const effectiveItems = selectedActivityId ? baseItems.filter((item) => item.key !== "activities") : baseItems;
    if (!isManagedProfile) {
      return effectiveItems;
    }
    const allowed = new Set(managedProfile?.menuAccess ?? []);
    return effectiveItems.filter((item) => {
      if (item.key === "modules") {
        return allowed.has("modules") || allowed.has("activities");
      }
      return allowed.has(item.key);
    });
  }, [isManagedProfile, isSuperAdminUser, managedProfile?.menuAccess, selectedActivityId]);

  return (
    <aside
      className="relative flex flex-col h-screen transition-all duration-300 border-r"
      style={{
        width: effectiveCollapsed ? "72px" : "240px",
        background: "hsl(var(--sidebar-background))",
        borderColor: "hsl(var(--sidebar-border))",
      }}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b" style={{ borderColor: "hsl(var(--sidebar-border))" }}>
        <div
          className="flex items-center justify-center w-10 h-10 rounded-xl flex-shrink-0"
        >
          <img src="/pilgo-logo.png" alt="Pilgo logo" className="w-full h-full object-cover rounded-lg" />
        </div>
        {!effectiveCollapsed && (
          <div className="animate-fade-in overflow-hidden min-w-0">
            <p className="font-display font-bold text-sm" style={{ color: "hsl(var(--sidebar-accent-foreground))" }}>Pilgo</p>
            <p className="text-[10px] whitespace-nowrap leading-tight" style={{ color: "hsl(var(--sidebar-foreground))" }}>Pilotage financier intelligent</p>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 py-4 space-y-0.5 overflow-y-auto">
        {visibleNavItems.map(({ key, to, icon: Icon, label }) => {
          const isActive = to === "/" ? location.pathname === "/" : location.pathname.startsWith(to);
          return (
            <Fragment key={to}>
            <NavLink to={to} onClick={onNavigate}>
              <div className={`nav-item ${isActive ? "active" : ""}`} title={effectiveCollapsed ? label : undefined}>
                <Icon size={18} className="flex-shrink-0" />
                {!effectiveCollapsed && <span className="animate-fade-in truncate">{label}</span>}
              </div>
            </NavLink>
            {key === "dashboard" && canViewIntelligence && (
              <NavLink to="/intelligence" onClick={onNavigate}>
                <div
                  className={`nav-item ${location.pathname.startsWith("/intelligence") ? "active" : ""}`}
                  title={
                    effectiveCollapsed
                      ? `Pilgo Intelligence${intelligenceBadgeCount ? ` ${intelligenceBadgeCount}` : ""}`
                      : undefined
                  }
                >
                  <BrainCircuit size={18} className="flex-shrink-0" />
                  {!effectiveCollapsed && (
                    <span className="animate-fade-in truncate">Pilgo Intelligence</span>
                  )}
                  {intelligenceBadgeCount > 0 && (
                    <span
                      className="ml-auto min-w-5 h-5 px-1 rounded-full flex items-center justify-center text-[10px] font-semibold"
                      style={{ background: "hsl(var(--destructive))", color: "hsl(var(--destructive-foreground))" }}
                      aria-label={`${intelligenceBadgeCount} notifications Pilgo Intelligence non lues`}
                    >
                      {intelligenceBadgeCount > 99
                        ? "99+"
                        : intelligenceBadgeCount}
                    </span>
                  )}
                </div>
              </NavLink>
            )}
            </Fragment>
          );
        })}
        {canViewIntelligence && !visibleNavItems.some((item) => item.key === "dashboard") && (
          <NavLink to="/intelligence" onClick={onNavigate}>
            <div className={`nav-item ${location.pathname.startsWith("/intelligence") ? "active" : ""}`}>
              <BrainCircuit size={18} className="flex-shrink-0" />
              {!effectiveCollapsed && <span className="animate-fade-in truncate">Pilgo Intelligence</span>}
              {intelligenceBadgeCount > 0 && (
                <span
                  className="ml-auto min-w-5 h-5 px-1 rounded-full flex items-center justify-center text-[10px] font-semibold"
                  style={{ background: "hsl(var(--destructive))", color: "hsl(var(--destructive-foreground))" }}
                >
                  {intelligenceBadgeCount > 99 ? "99+" : intelligenceBadgeCount}
                </span>
              )}
            </div>
          </NavLink>
        )}

        {moduleUsages.length > 0 && (
          <div className="pt-3 mt-3 border-t" style={{ borderColor: "hsl(var(--sidebar-border))" }}>
            {!effectiveCollapsed && (
              <p className="px-3 pb-2 text-[11px] uppercase tracking-wide" style={{ color: "hsl(var(--sidebar-foreground))" }}>
                Modules
              </p>
            )}
            {moduleUsages.map(({ module, activities: moduleActivities }) => {
              const firstMenuPath = module.menus[0]?.path ?? "stock";
              const remembered = lastActivityByModule[module.id];
              const targetActivity =
                moduleActivities.find((activity) => activity.id === remembered) ?? moduleActivities[0];
              const to = `/activities/${targetActivity.id}/modules/${module.id}/${firstMenuPath}`;
              const isActive = new RegExp(`^/activities/[^/]+/modules/${module.id}(/|$)`).test(location.pathname);
              const tooltip = effectiveCollapsed ? module.name : undefined;
              return (
                <NavLink key={module.id} to={to} onClick={onNavigate}>
                  <div className={`nav-item ${isActive ? "active" : ""}`} title={tooltip}>
                    <DynamicIcon
                      name={module.icon}
                      size={18}
                      className="flex-shrink-0"
                      style={{ color: `hsl(var(--${module.color}))` }}
                    />
                    {!effectiveCollapsed && <span className="animate-fade-in truncate">{module.name}</span>}
                    {!effectiveCollapsed && moduleActivities.length > 1 && (
                      <span
                        className="ml-auto text-[10px] tabular-nums"
                        style={{ color: "hsl(var(--sidebar-foreground))" }}
                        title={moduleActivities.map((activity) => activity.name).join(", ")}
                      >
                        {moduleActivities.length}
                      </span>
                    )}
                  </div>
                </NavLink>
              );
            })}
          </div>
        )}
      </nav>

      {/* Collapse toggle */}
      {!isDrawer && (
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="absolute -right-3.5 top-20 flex items-center justify-center w-7 h-7 rounded-full border z-10 transition-all hover:scale-110"
          style={{
            background: "hsl(var(--card))",
            borderColor: "hsl(var(--border))",
            color: "hsl(var(--muted-foreground))",
          }}
        >
          {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>
      )}
    </aside>
  );
}



