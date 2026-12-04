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
      { id: "menu-client", label: "Clients", icon: "Users", path: "clients" },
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

