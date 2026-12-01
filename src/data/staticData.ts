export type ActivityType = "SALARY" | "BUSINESS" | "FREELANCE" | "OTHER";
export type PaymentType = "CASH" | "CARD" | "MOBILE";
export type BudgetPeriod = "DAY" | "WEEK" | "MONTH";
export type LoanType = "BANK" | "FRIEND" | "COMPANY" | "OTHER";
export type LoanStatus = "ACTIVE" | "PAID";
export type LoanDirection = "BORROWED" | "LENT";

export interface Activity {
  id: string;
  name: string;
  type: ActivityType;
  description?: string;
  startDate: string;
  userId: string;
}

export interface Investment {
  id: string;
  amount: number;
  paymentType?: PaymentType;
  date: string;
  note?: string;
  fromActivityId: string;
  toActivityId: string;
}

export interface Income {
  id: string;
  amount: number;
  paymentType?: PaymentType;
  // Montant prélevé sur le solde en espèces (frais payés en cash).
  cashFee?: number;
  date: string;
  createdAt?: string;
  description?: string;
  activityId?: string;
  recurringIncomeId?: string;
  userId: string;
}

export interface Category {
  id: string;
  name: string;
  icon?: string;
  color?: string;
  userId: string;
}

export interface Expense {
  id: string;
  amount: number;
  paymentType?: PaymentType;
  date: string;
  createdAt?: string;
  description?: string;
  categoryId?: string;
  activityId?: string;
  recurringExpenseId?: string;
  userId: string;
}

export interface Withdrawal {
  id: string;
  amount: number;
  // Compte source du transfert.
  paymentType?: PaymentType;
  // Compte destination du transfert.
  destinationType?: PaymentType;
  // Montant prélevé sur le solde en espèces (frais payés en cash).
  cashFee?: number;
  date: string;
  createdAt?: string;
  description?: string;
  activityId: string;
  userId: string;
}

export interface Budget {
  id: string;
  amount: number;
  period: BudgetPeriod;
  startDate: string;
  activityId?: string;
  userId: string;
}

export interface LoanPayment {
  id: string;
  amount: number;
  paymentType?: PaymentType;
  date: string;
  note?: string;
  loanId: string;
}

export interface Loan {
  id: string;
  totalAmount: number;
  remainingAmount: number;
  settledOutsideSystem?: boolean;
  paymentType?: PaymentType;
  direction?: LoanDirection;
  type: LoanType;
  lenderName: string;
  description?: string;
  interestRate?: number;
  startDate: string;
  endDate?: string;
  createdAt?: string;
  status: LoanStatus;
  activityId?: string;
  userId: string;
  payments: LoanPayment[];
}

export function formatCurrency(amount: number): string {
  const formatted = new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
  return `${formatted} MGA`;
}

export function formatDate(date: string): string {
  return new Date(date).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// ── Modules ──────────────────────────────────────────────
export interface ModuleMenu {
  id: string;
  label: string;
  icon: string; // lucide icon name
  path: string; // route segment
}

export interface AppModule {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string; // CSS variable name
  menus: ModuleMenu[];
}

export const PREDEFINED_MODULES: AppModule[] = [
  {
    id: "mod-vente",
    name: "Gestion de vente",
    description: "Gestion des ventes, stocks, factures et produits",
    icon: "ShoppingCart",
    color: "primary",
    menus: [
      { id: "menu-stock", label: "Stock", icon: "Package", path: "stock" },
      { id: "menu-facture", label: "Factures", icon: "FileText", path: "factures" },
      { id: "menu-produit", label: "Produits", icon: "Box", path: "produits" },
      { id: "menu-product-category", label: "Categories", icon: "Tags", path: "categories-produits" },
      { id: "menu-client", label: "Clients", icon: "Users", path: "clients" },
    ],
  },
  {
    id: "mod-comptabilite-generale",
    name: "Comptabilité générale",
    description: "Journal, grand livre, balance, bilan et compte de résultat",
    icon: "BookOpen",
    color: "chart-2",
    menus: [
      { id: "menu-journal", label: "Journal", icon: "BookOpen", path: "journal" },
      { id: "menu-plan-comptable", label: "Plan comptable", icon: "List", path: "plan-comptable" },
      { id: "menu-balance", label: "Balance", icon: "Scale", path: "balance" },
      { id: "menu-bilan", label: "Bilan", icon: "BarChart3", path: "bilan" },
    ],
  },
  {
    id: "mod-comptabilite-analytique",
    name: "Comptabilité analytique",
    description: "Centres de coût, activités, projets et rentabilité détaillée",
    icon: "PieChart",
    color: "chart-4",
    menus: [
      { id: "menu-centres-cout", label: "Centres de coût", icon: "Network", path: "centres-cout" },
      { id: "menu-projets", label: "Projets", icon: "FolderKanban", path: "projets" },
      { id: "menu-repartition", label: "Répartition", icon: "GitBranch", path: "repartition" },
      { id: "menu-rentabilite", label: "Rentabilité", icon: "TrendingUp", path: "rentabilite" },
    ],
  },
  {
    id: "mod-comptabilite-fiscale",
    name: "Comptabilité fiscale",
    description: "TVA collectée, TVA déductible, déclarations et rapports fiscaux",
    icon: "ReceiptText",
    color: "chart-5",
    menus: [
      { id: "menu-tva-collectee", label: "TVA collectée", icon: "ArrowDownLeft", path: "tva-collectee" },
      { id: "menu-tva-deductible", label: "TVA déductible", icon: "ArrowUpRight", path: "tva-deductible" },
      { id: "menu-declarations", label: "Déclarations", icon: "FileCheck2", path: "declarations" },
      { id: "menu-rapports-fiscaux", label: "Rapports fiscaux", icon: "FileBarChart", path: "rapports-fiscaux" },
    ],
  },
  {
    id: "mod-comptabilite-client",
    name: "Comptabilité client",
    description: "Facturation, créances, règlements clients et relances",
    icon: "Users",
    color: "primary",
    menus: [
      { id: "menu-facturation", label: "Facturation", icon: "FileText", path: "facturation" },
      { id: "menu-creances", label: "Créances", icon: "BadgeDollarSign", path: "creances" },
      { id: "menu-reglements-clients", label: "Règlements", icon: "WalletCards", path: "reglements-clients" },
      { id: "menu-relances", label: "Relances", icon: "BellRing", path: "relances" },
    ],
  },
  {
    id: "mod-comptabilite-fournisseur",
    name: "Comptabilité fournisseur",
    description: "Bons de commande, dettes fournisseurs, factures et paiements",
    icon: "Truck",
    color: "purple",
    menus: [
      { id: "menu-bons-commande", label: "Bons de commande", icon: "ClipboardList", path: "bons-commande" },
      { id: "menu-dettes", label: "Dettes", icon: "CircleDollarSign", path: "dettes" },
      { id: "menu-factures-fournisseurs", label: "Factures", icon: "Receipt", path: "factures-fournisseurs" },
      { id: "menu-paiements", label: "Paiements", icon: "CreditCard", path: "paiements" },
    ],
  },
  {
    id: "mod-comptabilite-immobilisations",
    name: "Comptabilité des immobilisations",
    description: "Acquisitions, amortissements, cessions et valeur nette comptable",
    icon: "Building2",
    color: "chart-3",
    menus: [
      { id: "menu-acquisitions", label: "Acquisitions", icon: "PlusCircle", path: "acquisitions" },
      { id: "menu-amortissements", label: "Amortissements", icon: "Activity", path: "amortissements" },
      { id: "menu-cessions", label: "Cessions", icon: "MinusCircle", path: "cessions" },
      { id: "menu-vnc", label: "VNC", icon: "Calculator", path: "vnc" },
    ],
  },
  {
    id: "mod-paie",
    name: "Gestion de paie",
    description: "Gestion des employés, fiches de paie et charges",
    icon: "Wallet",
    color: "chart-3",
    menus: [
      { id: "menu-employes", label: "Employés", icon: "UserCheck", path: "employes" },
      { id: "menu-fiches-paie", label: "Fiches de paie", icon: "Receipt", path: "fiches-paie" },
      { id: "menu-charges", label: "Charges sociales", icon: "PiggyBank", path: "charges" },
      { id: "menu-conges", label: "Congés", icon: "Calendar", path: "conges" },
    ],
  },
  {
    id: "mod-calendrier",
    name: "Calendrier & automatisation",
    description: "Planifiez des événements, recevez des notifications et déclenchez des actions automatiques",
    icon: "CalendarClock",
    color: "primary",
    menus: [
      { id: "menu-cal-agenda", label: "Agenda", icon: "Calendar", path: "agenda" },
      { id: "menu-cal-automations", label: "Automatisations", icon: "Zap", path: "automatisations" },
    ],
  },
  {
    id: "mod-gantt",
    name: "Planning & Kanban",
    description: "Visualisez les activités sous forme de planning et de tableau Kanban, avec tâches et jalons",
    icon: "GitBranchPlus",
    color: "chart-4",
    menus: [
      { id: "menu-gantt-board", label: "Tableau", icon: "GanttChartSquare", path: "tableau" },
      { id: "menu-kanban-board", label: "Kanban", icon: "Columns3", path: "kanban" },
    ],
  },
  {
    id: "mod-tresorerie",
    name: "Suivi de trésorerie",
    description: "Encaissements, décaissements et prévisions de trésorerie",
    icon: "TrendingUp",
    color: "chart-4",
    menus: [
      { id: "menu-encaissements", label: "Encaissements", icon: "ArrowDownLeft", path: "encaissements" },
      { id: "menu-decaissements", label: "Décaissements", icon: "ArrowUpRight", path: "decaissements" },
      { id: "menu-previsions", label: "Prévisions", icon: "LineChart", path: "previsions" },
      { id: "menu-rapports", label: "Rapports", icon: "FileBarChart", path: "rapports" },
    ],
  },

  {
    id: "mod-pilgo-intelligence",
    name: "Pilgo Intelligence",
    description: "Analysez vos finances intelligemment grâce à des algorithmes statistiques permettant de détecter les anomalies, anticiper les dépenses et mieux comprendre vos habitudes financières.",
    icon: "BrainCircuit",
    color: "primary",
    menus: [
      { id: "menu-anomalies", label: "Anomalies", icon: "TriangleAlert", path: "anomalies" },
    ],
  },
];

// Many-to-many link between Activity and Module
export interface ActivityModuleLink {
  activityId: string;
  moduleId: string;
}

