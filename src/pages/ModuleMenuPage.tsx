import { useEffect } from "react";
import { useParams, useNavigate, useSearchParams, Link } from "react-router-dom";
import { ArrowLeft, LayoutGrid } from "lucide-react";
import * as Icons from "lucide-react";
import Header from "@/components/layout/Header";
import { PREDEFINED_MODULES } from "@/data/staticData";
import { getCurrentUser } from "@/api/authApi";
import { useActiveManagedProfile } from "@/hooks/useActiveManagedProfile";
import ActivityScopeSwitcher from "@/components/layout/ActivityScopeSwitcher";
import { useModuleActivities } from "@/hooks/useModuleActivities";
import { useModuleNavigationStore } from "@/stores/moduleNavigationStore";
import { useScopeActivities } from "@/hooks/useScopeActivities";
import { ModuleScopeContext } from "@/pages/modules/moduleScope";

/** Seul le module Calendrier propose la vue « Toutes les activités ». */
const CALENDAR_MODULE_ID = "mod-calendrier";
const ALL_SCOPE_PARAM = "all";
const ALL_ACTIVITIES_OPTION_ID = "__all_activities__";
import {
  getModuleStatusLabel,
  isModuleBlockedByStatus,
  useModuleCatalogStore,
} from "@/stores/moduleCatalogStore";

// ── Vente ──
import StockPage from "@/pages/modules/sale-management/StockPage";
import FacturesPage from "@/pages/modules/sale-management/FacturesPage";
import ProduitsPage from "@/pages/modules/sale-management/ProduitsPage";
import ClientsPage from "@/pages/modules/sale-management/ClientsPage";

// ── Comptabilité ──
import JournalPage from "@/pages/modules/accounting-management/JournalPage";
import PlanComptablePage from "@/pages/modules/accounting-management/PlanComptablePage";
import BilanPage from "@/pages/modules/accounting-management/BilanPage";
import TresoreriePage from "@/pages/modules/accounting-management/TresoreriePage";
import StaticAccountingPage from "@/pages/modules/accounting-management/StaticAccountingPage";

// ── Paie ──
import EmployesPage from "@/pages/modules/payroll-management/EmployesPage";
import FichesPaiePage from "@/pages/modules/payroll-management/FichesPaiePage";
import ChargesPage from "@/pages/modules/payroll-management/ChargesPage";
import CongesPage from "@/pages/modules/payroll-management/CongesPage";

// ── Trésorerie ──
import EncaissementsPage from "@/pages/modules/cash-management/EncaissementsPage";
import DecaissementsPage from "@/pages/modules/cash-management/DecaissementsPage";
import PrevisionsPage from "@/pages/modules/cash-management/PrevisionsPage";
import RapportsPage from "@/pages/modules/cash-management/RapportsPage";

// ── Calendrier ──
import AgendaPage from "@/pages/modules/calendar-management/AgendaPage";
import AutomationsPage from "@/pages/modules/calendar-management/AutomationsPage";
import GanttPage from "@/pages/modules/gantt-management/GanttPage";
import KanbanPage from "@/pages/modules/gantt-management/KanbanPage";

const PAGE_MAP: Record<string, React.ComponentType> = {
  // Vente
  stock: StockPage,
  factures: FacturesPage,
  produits: ProduitsPage,
  clients: ClientsPage,
  // Comptabilité
  journal: JournalPage,
  "plan-comptable": PlanComptablePage,
  balance: StaticAccountingPage,
  bilan: BilanPage,
  tresorerie: TresoreriePage,
  "centres-cout": StaticAccountingPage,
  projets: StaticAccountingPage,
  repartition: StaticAccountingPage,
  rentabilite: StaticAccountingPage,
  "tva-collectee": StaticAccountingPage,
  "tva-deductible": StaticAccountingPage,
  declarations: StaticAccountingPage,
  "rapports-fiscaux": StaticAccountingPage,
  facturation: StaticAccountingPage,
  creances: StaticAccountingPage,
  "reglements-clients": StaticAccountingPage,
  relances: StaticAccountingPage,
  "bons-commande": StaticAccountingPage,
  dettes: StaticAccountingPage,
  "factures-fournisseurs": StaticAccountingPage,
  paiements: StaticAccountingPage,
  acquisitions: StaticAccountingPage,
  amortissements: StaticAccountingPage,
  cessions: StaticAccountingPage,
  vnc: StaticAccountingPage,
  // Paie
  employes: EmployesPage,
  "fiches-paie": FichesPaiePage,
  charges: ChargesPage,
  conges: CongesPage,
  // Trésorerie
  encaissements: EncaissementsPage,
  decaissements: DecaissementsPage,
  previsions: PrevisionsPage,
  rapports: RapportsPage,
  // Calendrier
  agenda: AgendaPage,
  automatisations: AutomationsPage,
  // Gantt
  tableau: GanttPage,
  kanban: KanbanPage,
};

function DynamicIcon({ name, ...props }: { name: string; size?: number; className?: string; style?: React.CSSProperties }) {
  const Icon = (Icons as unknown as Record<string, React.ComponentType<any>>)[name];
  return Icon ? <Icon {...props} /> : <LayoutGrid {...props} />;
}

export default function ModuleMenuPage() {
  const { activityId, moduleId, menuPath } = useParams<{ activityId: string; moduleId: string; menuPath: string }>();
  const navigate = useNavigate();
  const currentUser = getCurrentUser();
  const isManagedProfile = Boolean(currentUser?.profileId);
  const { data: managedProfile, isLoading: isLoadingManagedProfile } = useActiveManagedProfile();
  const getModuleStatus = useModuleCatalogStore((s) => s.getModuleStatus);

  // Activités (dans le filtre du header) qui utilisent ce module. Le filtre du
  // header n'est jamais modifié : on navigue entre activités via la barre.
  const { getModuleActivities, isLoading: moduleActivitiesLoading } = useModuleActivities();
  const moduleActivities = getModuleActivities(moduleId);
  const activityInScope = moduleActivities.some((activity) => activity.id === activityId);
  const rememberActivity = useModuleNavigationStore((s) => s.rememberActivity);

  // Exception Calendrier : option « Toutes » en fin de barre, uniquement quand
  // le header est lui-même sur « Toutes les activités ».
  const [searchParams] = useSearchParams();
  const { allActivitiesSelected } = useScopeActivities();
  const allOptionAvailable = moduleId === CALENDAR_MODULE_ID && allActivitiesSelected;
  const scopeParam = searchParams.get("scope");
  const showAllScope = allOptionAvailable && scopeParam === ALL_SCOPE_PARAM;
  const scopeQuery = showAllScope ? `?scope=${ALL_SCOPE_PARAM}` : "";

  const goToActivity = (nextActivityId: string, replace = false) => {
    navigate(`/activities/${nextActivityId}/modules/${moduleId}/${menuPath}`, { replace });
  };

  const handleScopeChange = (nextId: string) => {
    if (nextId === ALL_ACTIVITIES_OPTION_ID) {
      navigate(`/activities/${activityId}/modules/${moduleId}/${menuPath}?scope=${ALL_SCOPE_PARAM}`);
      return;
    }
    goToActivity(nextId);
  };

  // « Toutes » demandé alors que le header filtre une activité : on retire l'option.
  useEffect(() => {
    if (scopeParam === ALL_SCOPE_PARAM && !allOptionAvailable) {
      navigate(`/activities/${activityId}/modules/${moduleId}/${menuPath}`, { replace: true });
    }
  }, [activityId, allOptionAvailable, menuPath, moduleId, navigate, scopeParam]);

  useEffect(() => {
    if (moduleId && activityId && activityInScope) {
      rememberActivity(moduleId, activityId);
    }
  }, [activityId, activityInScope, moduleId, rememberActivity]);

  // L'activité de l'URL n'est plus dans le filtre du header (ou n'utilise pas
  // le module) : on bascule sur la première activité concernée.
  const fallbackActivityId = moduleActivities[0]?.id;
  useEffect(() => {
    if (moduleActivitiesLoading || activityInScope || !fallbackActivityId) return;
    navigate(`/activities/${fallbackActivityId}/modules/${moduleId}/${menuPath}`, { replace: true });
  }, [activityInScope, fallbackActivityId, menuPath, moduleActivitiesLoading, moduleId, navigate]);

  const module = PREDEFINED_MODULES.find((m) => m.id === moduleId);
  const menu = module?.menus.find((m) => m.path === menuPath);
  const moduleStatus = moduleId ? getModuleStatus(moduleId) : "FREE";
  const moduleBlocked = isModuleBlockedByStatus(moduleStatus);

  if (moduleBlocked) {
    return (
      <div className="animate-fade-in p-6">
        <button onClick={() => navigate(`/activities/${activityId}`)} className="flex items-center gap-2 text-sm mb-4" style={{ color: "hsl(var(--muted-foreground))" }}>
          <ArrowLeft size={16} /> Retour
        </button>
        <p style={{ color: "hsl(var(--muted-foreground))" }}>
          Ce module est indisponible ({getModuleStatusLabel(moduleStatus)}).
        </p>
      </div>
    );
  }

  if (isManagedProfile) {
    if (isLoadingManagedProfile) {
      return null;
    }

    const allowed = Boolean(managedProfile?.moduleLinks?.includes(`${activityId}::${moduleId}`));
    if (!allowed) {
      return (
        <div className="animate-fade-in p-6">
          <button onClick={() => navigate(`/activities/${activityId}`)} className="flex items-center gap-2 text-sm mb-4" style={{ color: "hsl(var(--muted-foreground))" }}>
            <ArrowLeft size={16} /> Retour
          </button>
          <p style={{ color: "hsl(var(--muted-foreground))" }}>Acces refuse.</p>
        </div>
      );
    }
  }

  if (!module || !menu) {
    return (
      <div className="animate-fade-in p-6">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm mb-4" style={{ color: "hsl(var(--muted-foreground))" }}>
          <ArrowLeft size={16} /> Retour
        </button>
        <p style={{ color: "hsl(var(--muted-foreground))" }}>Page introuvable.</p>
      </div>
    );
  }

  if (!moduleActivitiesLoading && moduleActivities.length === 0) {
    return (
      <div className="animate-fade-in">
        <Header title={module.name} subtitle="Module" />
        <div className="p-6">
          <div className="stat-card text-center py-12">
            <DynamicIcon name={module.icon} size={40} className="mx-auto mb-3" style={{ color: `hsl(var(--${module.color}))` }} />
            <p className="font-display font-semibold" style={{ color: "hsl(var(--foreground))" }}>
              Aucune activité sélectionnée n'utilise ce module
            </p>
            <p className="text-sm mt-2 max-w-md mx-auto" style={{ color: "hsl(var(--muted-foreground))" }}>
              Changez le filtre d'activité en haut de page, ou activez {module.name} sur une activité depuis la page Modules.
            </p>
            <Link to="/modules" className="inline-block mt-5 text-sm font-medium" style={{ color: "hsl(var(--primary))" }}>
              Ouvrir les modules
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const PageComponent = PAGE_MAP[menuPath!];

  return (
    <div className="animate-fade-in">
      {/* Top bar: back + module name */}
      <div className="px-6 pt-4 pb-2 flex items-center gap-3">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <DynamicIcon name={module.icon} size={16} style={{ color: `hsl(var(--${module.color}))` }} />
          <span className="text-sm font-semibold truncate" style={{ color: "hsl(var(--foreground))" }}>{module.name}</span>
          <div className="flex items-center gap-2 ml-auto flex-shrink-0">
            {moduleId?.startsWith("mod-comptabilite-") && <span className="badge-warning text-[10px]">En cours</span>}
            {moduleId === "mod-vente" && <span className="badge-income text-[10px]">Disponible</span>}
          </div>
        </div>
      </div>

      {/* Activités utilisant ce module (le filtre du header reste inchangé) */}
      {moduleActivities.length > 0 && activityId && (
        <div className="px-6 pb-2">
          <ActivityScopeSwitcher
            activities={moduleActivities}
            activeActivityId={showAllScope ? ALL_ACTIVITIES_OPTION_ID : activityId}
            onChange={handleScopeChange}
            label="Activité"
            hint={
              showAllScope
                ? "calendrier de toutes les activités"
                : moduleActivities.length > 1
                  ? `${moduleActivities.length} activités utilisent ce module`
                  : "seule activité utilisant ce module"
            }
            trailingOption={
              allOptionAvailable
                ? {
                    id: ALL_ACTIVITIES_OPTION_ID,
                    label: "Toutes",
                    title: "Afficher le calendrier de toutes les activités",
                  }
                : undefined
            }
          />
        </div>
      )}

      {/* Menu navigation tabs */}
      <div className="px-6 pb-2">
        <div
          className="flex gap-1 overflow-x-auto rounded-lg p-1"
          style={{ background: "hsl(var(--secondary))" }}
        >
          {module.menus.map((m) => {
            const isActive = m.path === menuPath;
            return (
              <Link
                key={m.id}
                to={`/activities/${activityId}/modules/${moduleId}/${m.path}${scopeQuery}`}
                className="flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium whitespace-nowrap transition-all"
                style={{
                  background: isActive ? "hsl(var(--background))" : "transparent",
                  color: isActive ? `hsl(var(--${module.color}))` : "hsl(var(--muted-foreground))",
                  boxShadow: isActive ? "0 1px 3px hsl(var(--foreground) / 0.1)" : "none",
                }}
              >
                <DynamicIcon name={m.icon} size={14} />
                {m.label}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Page content */}
      {PageComponent ? (
        <ModuleScopeContext.Provider value={{ showAllActivities: showAllScope }}>
          <PageComponent key={`${activityId}:${showAllScope ? "all" : "one"}`} />
        </ModuleScopeContext.Provider>
      ) : (
        <div className="p-6">
          <div className="stat-card text-center py-16">
            <DynamicIcon name={menu.icon} size={48} className="mx-auto mb-4" style={{ color: `hsl(var(--${module.color}))` }} />
            <p className="font-display font-semibold text-lg" style={{ color: "hsl(var(--foreground))" }}>
              {menu.label}
            </p>
            <p className="text-sm mt-2 max-w-md mx-auto" style={{ color: "hsl(var(--muted-foreground))" }}>
              Cette page est prête à accueillir les fonctionnalités de <strong>{menu.label}</strong>.
            </p>
            <div className="mt-6 inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm" style={{ background: "hsl(var(--secondary))", color: "hsl(var(--muted-foreground))" }}>
              <LayoutGrid size={14} />
              Contenu à venir
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
