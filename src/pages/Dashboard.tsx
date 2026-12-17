import { useEffect, useMemo, useState } from "react";
import {
  Activity as ActivityIcon,
  ArrowLeftRight,
  CreditCard,
  HandCoins,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import Header from "@/components/layout/Header";
import { getDashboardStats, type DashboardStats } from "@/api/dashboardApi";
import { getBalanceOverview, type BalanceOverview } from "@/api/balanceApi";
import { getInvestments } from "@/api/investmentApi";
import { getLoans, getLoanPaymentHistory } from "@/api/loanApi";
import { formatCurrency, formatDate } from "@/data/staticData";
import type { Investment, Loan } from "@/data/staticData";
import { compareByMostRecent } from "@/lib/recent-sort";
import { useActivityFilterStore } from "@/stores/activityFilterStore";

/* StatCard */

function StatCard({
  label,
  value,
  icon: Icon,
  variant,
  hint,
  delay = 0,
}: {
  label: string;
  value: string;
  icon: React.ElementType;
  variant: "income" | "expense" | "loan" | "invest" | "default";
  hint?: string;
  delay?: number;
}) {
  const variantClass = {
    income: "stat-card-income",
    expense: "stat-card-expense",
    loan: "stat-card-loan",
    invest: "stat-card-invest",
    default: "",
  }[variant];

  const iconColors = {
    income: "hsl(var(--primary))",
    expense: "hsl(var(--destructive))",
    loan: "hsl(var(--warning))",
    invest: "hsl(var(--purple))",
    default: "hsl(var(--accent))",
  }[variant];

  const iconBg = {
    income: "hsl(var(--primary-dim))",
    expense: "hsl(var(--destructive-dim))",
    loan: "hsl(var(--warning-dim))",
    invest: "hsl(var(--purple-dim))",
    default: "hsl(var(--secondary))",
  }[variant];

  const accentColor = {
    income: "hsl(var(--primary))",
    expense: "hsl(var(--destructive))",
    loan: "hsl(var(--warning))",
    invest: "hsl(var(--purple))",
    default: "hsl(var(--accent))",
  }[variant];

  return (
    <div
      className={`stat-card ${variantClass} animate-fade-in group transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl relative overflow-hidden`}
      style={{ animationDelay: `${delay}ms`, animationFillMode: "both" }}
    >
      {/* subtle left accent bar */}
      <div
        className="absolute left-0 top-0 bottom-0 w-0.5 rounded-l-full opacity-60"
        style={{ background: accentColor }}
      />

      <div className="mb-4 flex items-start justify-between">
        <div
          className="flex h-10 w-10 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110"
          style={{ background: iconBg }}
        >
          <Icon size={18} style={{ color: iconColors }} />
        </div>
      </div>
      <p className="mb-1 text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
        {label}
      </p>
      <p className="text-2xl font-display font-bold" style={{ color: "hsl(var(--foreground))" }}>
        {value}
      </p>
      {hint ? (
        <p className="mt-2 text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/* Constants */

const CHART_COLORS = [
  "#10b981",
  "#3b82f6",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#ec4899",
  "#06b6d4",
  "#f97316",
];

const CustomTooltipStyle = {
  contentStyle: {
    background: "hsl(225, 27%, 12%)",
    border: "1px solid hsl(224, 22%, 18%)",
    borderRadius: "8px",
    fontSize: "12px",
    color: "hsl(213, 31%, 93%)",
  },
};

const EMPTY_DASHBOARD: DashboardStats = {
  totals: {
    income: 0,
    expense: 0,
    activeLoans: 0,
    toRecoverLoans: 0,
    investments: 0,
    balance: 0,
    activeLoanCount: 0,
    toRecoverLoanCount: 0,
  },
  paymentBalances: {
    card: 0,
    cash: 0,
    mobile: 0,
  },
  monthlyData: [],
  expensesByCategory: [],
  recentTransactions: [],
  activeLoans: [],
  toRecoverLoans: [],
  activities: [],
};

const ACTIVITY_TYPE_COLORS: Record<string, string> = {
  SALARY: "badge-income",
  BUSINESS: "badge-purple",
  FREELANCE: "badge-info",
  OTHER: "badge-warning",
};

const ACTIVITY_TYPE_LABELS: Record<string, string> = {
  SALARY: "Salaire",
  BUSINESS: "Business",
  FREELANCE: "Freelance",
  OTHER: "Autre",
};

/* Dashboard */

export default function Dashboard() {
  const selectedActivityId = useActivityFilterStore((state) => state.selectedActivityId);
  const isAllActivitiesSelected = !selectedActivityId || selectedActivityId === "all";
  const [dashboard, setDashboard] = useState<DashboardStats>(EMPTY_DASHBOARD);
  const [balanceOverview, setBalanceOverview] = useState<BalanceOverview | null>(null);
  const [investmentList, setInvestmentList] = useState<Investment[]>([]);
  const [loanList, setLoanList] = useState<Loan[]>([]);
  const [isStatsLoading, setIsStatsLoading] = useState(true);

  const recentTransactions = useMemo(
    () =>
      [...dashboard.recentTransactions]
        .sort(compareByMostRecent(["createdAt", "date"]))
        .slice(0, 6),
    [dashboard.recentTransactions],
  );

  type RecentAction =
    | {
        id: string;
        kind: "income";
        amount: number;
        date: string;
        createdAt?: string;
        description?: string;
        activityName?: string;
        categoryName?: string;
        categoryIcon?: string;
      }
    | {
        id: string;
        kind: "expense";
        amount: number;
        date: string;
        createdAt?: string;
        description?: string;
        activityName?: string;
        categoryName?: string;
        categoryIcon?: string;
      }
    | {
        id: string;
        kind: "loan";
        amount: number;
        date: string;
        createdAt?: string;
        direction?: string;
        lenderName: string;
        activityName?: string;
      }
    | {
        id: string;
        kind: "loanPayment";
        amount: number;
        date: string;
        loanId: string;
        lenderName: string;
        direction?: string;
        activityName?: string;
        note?: string;
      }
    | {
        id: string;
        kind: "investment";
        amount: number;
        date: string;
        createdAt?: string;
        fromActivityId: string;
        toActivityId: string;
        fromActivityName?: string;
        toActivityName?: string;
      };

  const activityNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const activity of dashboard.activities) {
      map.set(activity.activityId, activity.name);
    }
    return map;
  }, [dashboard.activities]);

  const recentActions = useMemo(() => {
    const filteredInvestments = isAllActivitiesSelected
      ? investmentList
      : investmentList.filter(
          (investment) =>
            investment.fromActivityId === selectedActivityId ||
            investment.toActivityId === selectedActivityId,
        );

    const filteredLoans = isAllActivitiesSelected
      ? loanList
      : loanList.filter((loan) => loan.activityId === selectedActivityId);

    const loanActions: RecentAction[] = filteredLoans.map((loan) => ({
      id: loan.id,
      kind: "loan",
      amount: loan.totalAmount,
      date: loan.startDate,
      direction: loan.direction,
      lenderName: loan.lenderName,
      ...(loan.activityId ? { activityName: activityNameById.get(loan.activityId) } : {}),
    }));

    const loanPaymentActions: RecentAction[] = filteredLoans.flatMap((loan) =>
      loan.payments.map((payment) => ({
        id: payment.id,
        kind: "loanPayment",
        amount: payment.amount,
        date: payment.date,
        loanId: payment.loanId,
        lenderName: loan.lenderName,
        direction: loan.direction,
        ...(loan.activityId ? { activityName: activityNameById.get(loan.activityId) } : {}),
        ...(payment.note ? { note: payment.note } : {}),
      })),
    );

    const investmentActions: RecentAction[] = filteredInvestments.map((investment) => ({
      id: investment.id,
      kind: "investment",
      amount: investment.amount,
      date: investment.date,
      fromActivityId: investment.fromActivityId,
      toActivityId: investment.toActivityId,
      fromActivityName: activityNameById.get(investment.fromActivityId),
      toActivityName: activityNameById.get(investment.toActivityId),
    }));

    const transactionActions: RecentAction[] = recentTransactions.map((tx) => ({
      id: tx.id,
      kind: tx.kind,
      amount: tx.amount,
      date: tx.date,
      ...(tx.createdAt ? { createdAt: tx.createdAt } : {}),
      ...(tx.description ? { description: tx.description } : {}),
      ...(tx.activityName ? { activityName: tx.activityName } : {}),
      ...(tx.categoryName ? { categoryName: tx.categoryName } : {}),
      ...(tx.categoryIcon ? { categoryIcon: tx.categoryIcon } : {}),
    }));

    const merged: RecentAction[] = [
      ...transactionActions,
      ...loanActions,
      ...loanPaymentActions,
      ...investmentActions,
    ];

    return merged.sort(compareByMostRecent<RecentAction>(["createdAt", "date"])).slice(0, 6);
  }, [activityNameById, investmentList, isAllActivitiesSelected, loanList, recentTransactions, selectedActivityId]);

  const activeLoans = useMemo(
    () =>
      [...dashboard.activeLoans]
        .sort(compareByMostRecent(["createdAt", "startDate", "date"]))
        .slice(0, 4),
    [dashboard.activeLoans],
  );

  const toRecoverLoans = useMemo(
    () =>
      [...dashboard.toRecoverLoans]
        .sort(compareByMostRecent(["createdAt", "startDate", "date"]))
        .slice(0, 4),
    [dashboard.toRecoverLoans],
  );

  const selectedBalanceBreakdown = balanceOverview && !isAllActivitiesSelected
    ? balanceOverview.activities.find((activity) => activity.activityId === selectedActivityId)?.balances
    : undefined;
  const displayedBalanceBreakdown = selectedBalanceBreakdown ?? balanceOverview?.global;
  const availablePaymentTotal = displayedBalanceBreakdown
    ? displayedBalanceBreakdown.cash.available + displayedBalanceBreakdown.card.available + displayedBalanceBreakdown.mobile.available
    : dashboard.paymentBalances.cash + dashboard.paymentBalances.card + dashboard.paymentBalances.mobile;
  const totalAvailableBalance = displayedBalanceBreakdown
    ? displayedBalanceBreakdown.card.available + displayedBalanceBreakdown.cash.available + displayedBalanceBreakdown.mobile.available
    : dashboard.totals.balance;
  const totalUnavailableBalance = displayedBalanceBreakdown
    ? displayedBalanceBreakdown.card.unavailable + displayedBalanceBreakdown.cash.unavailable + displayedBalanceBreakdown.mobile.unavailable
    : 0;
  const totalTrackedBalance = displayedBalanceBreakdown
    ? displayedBalanceBreakdown.card.total + displayedBalanceBreakdown.cash.total + displayedBalanceBreakdown.mobile.total
    : dashboard.totals.balance;

  /* Expense ratio (income vs expense) for the hero bar */
  const expenseBarWidth = useMemo(() => {
    const total = dashboard.totals.income + dashboard.totals.expense;
    if (total === 0) return { income: 50, expense: 50 };
    return {
      income: Math.round((dashboard.totals.income / total) * 100),
      expense: Math.round((dashboard.totals.expense / total) * 100),
    };
  }, [dashboard.totals.income, dashboard.totals.expense]);

  // Activity-scoped statistics: the only request that depends on the selected
  // activity, so it is the only one replayed when the activity changes.
  useEffect(() => {
    let cancelled = false;
    setIsStatsLoading(true);

    getDashboardStats({ activityId: selectedActivityId ?? undefined })
      .then((stats) => {
        if (!cancelled) setDashboard(stats);
      })
      .catch((error) => {
        if (cancelled) return;
        console.error("Impossible de charger les statistiques dashboard depuis l'API.", error);
        setDashboard(EMPTY_DASHBOARD);
      })
      .finally(() => {
        if (!cancelled) setIsStatsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedActivityId]);

  // Not activity-scoped (filtered in the page), so loaded once per visit.
  // Each block is shown as soon as its own data arrives.
  useEffect(() => {
    let cancelled = false;

    getBalanceOverview()
      .then((balances) => {
        if (!cancelled) setBalanceOverview(balances);
      })
      .catch(() => {
        if (!cancelled) setBalanceOverview(null);
      });

    getInvestments()
      .then((investments) => {
        if (!cancelled) setInvestmentList(investments);
      })
      .catch((error) => {
        console.error("Impossible de charger les investissements.", error);
      });

    Promise.all([getLoans(), getLoanPaymentHistory()])
      .then(([remoteLoans, paymentHistory]) => {
        if (cancelled) return;
        const paymentsByLoanId = new Map(paymentHistory.map((item) => [item.loanId, item.payments]));
        setLoanList(
          remoteLoans.map((loan) => ({
            ...loan,
            payments: [...(paymentsByLoanId.get(loan.id) || loan.payments || [])],
          })),
        );
      })
      .catch((error) => {
        console.error("Impossible de charger les prêts.", error);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="animate-fade-in">
      <Header title="Tableau de bord" subtitle="Vue d'ensemble de votre activité" />

      <div
        className="space-y-6 p-6 transition-opacity duration-300"
        style={{ opacity: isStatsLoading ? 0.6 : 1 }}
        aria-busy={isStatsLoading}
      >

        {/* Hero + Stat Cards */}
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.4fr_1fr]">

          {/* Hero balance */}
          <section
            className="relative overflow-hidden rounded-2xl border p-6 animate-fade-in"
            style={{
              background:
                "radial-gradient(circle at top left, hsl(158 64% 52% / 0.16), transparent 32%), linear-gradient(135deg, hsl(225, 27%, 12%), hsl(222, 24%, 16%))",
              borderColor: "hsl(var(--border))",
            }}
          >
            <div
              className="absolute right-0 top-0 h-32 w-32 rounded-full blur-3xl"
              style={{ background: "hsl(var(--primary) / 0.16)" }}
            />
            <div className="relative space-y-6">
              <div className="flex flex-col gap-6">

                {/* TOP: solde */}
                <div>
                  <p className="text-xs uppercase tracking-widest text-muted-foreground">
                    Solde disponible
                  </p>

                  <p className="text-5xl font-bold mt-2">
                    {formatCurrency(totalAvailableBalance)}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">Total suivi : {formatCurrency(totalTrackedBalance)} · Non disponible : {formatCurrency(totalUnavailableBalance)}</p>
                </div>

                {/* MIDDLE: proportion entrées / sorties */}
                <div className="space-y-2">
                  <div className="flex h-2 w-full overflow-hidden rounded-full bg-border">
                    <div
                      className="h-full transition-all duration-700"
                      style={{
                        width: `${expenseBarWidth.income}%`,
                        background: "var(--gradient-primary)",
                      }}
                    />
                    <div
                      className="h-full transition-all duration-700"
                      style={{
                        width: `${expenseBarWidth.expense}%`,
                        background: "var(--gradient-danger)",
                      }}
                    />
                  </div>

                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>💵 Entrées {expenseBarWidth.income}%</span>
                    <span>💸 Sorties {expenseBarWidth.expense}%</span>
                  </div>
                </div>

                {/* BOTTOM: répartition paiement (REMPLACE le pie chart) */}
                <div className="grid grid-cols-3 gap-4">

                  {/* CASH */}
                  <div className="p-4 rounded-xl border border-border bg-muted/30">
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-muted-foreground">Cash</span>
                      <span className="text-lg">💵</span>
                    </div>

                    <p className="text-lg font-semibold mt-2">
                      {formatCurrency(displayedBalanceBreakdown?.cash.available ?? dashboard.paymentBalances.cash)}
                    </p>
                    <p className="mt-1 text-[10px] text-emerald-400">Disponible</p>
                    <p className="mt-1 text-[10px] text-muted-foreground">Non disponible : {formatCurrency(displayedBalanceBreakdown?.cash.unavailable ?? 0)}</p>

                    <div className="mt-2 h-1.5 rounded-full bg-border overflow-hidden">
                      <div
                        className="h-full bg-green-500"
                        style={{
                          width: `${((displayedBalanceBreakdown?.cash.available ?? dashboard.paymentBalances.cash) /
                            (availablePaymentTotal || 1)) *
                            100
                            }%`,
                        }}
                      />
                    </div>
                  </div>

                  {/* CARD */}
                  <div className="p-4 rounded-xl border border-border bg-muted/30">
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-muted-foreground">Carte</span>
                      <span className="text-lg">💳</span>
                    </div>

                    <p className="text-lg font-semibold mt-2">
                      {formatCurrency(displayedBalanceBreakdown?.card.available ?? dashboard.paymentBalances.card)}
                    </p>
                    <p className="mt-1 text-[10px] text-emerald-400">Disponible</p>
                    <p className="mt-1 text-[10px] text-muted-foreground">Non disponible : {formatCurrency(displayedBalanceBreakdown?.card.unavailable ?? 0)}</p>

                    <div className="mt-2 h-1.5 rounded-full bg-border overflow-hidden">
                      <div
                        className="h-full bg-blue-500"
                        style={{
                          width: `${((displayedBalanceBreakdown?.card.available ?? dashboard.paymentBalances.card) /
                            (availablePaymentTotal || 1)) *
                            100
                            }%`,
                        }}
                      />
                    </div>
                  </div>

                  {/* MOBILE */}
                  <div className="p-4 rounded-xl border border-border bg-muted/30">
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-muted-foreground">Mobile</span>
                      <span className="text-lg">📱</span>
                    </div>

                    <p className="text-lg font-semibold mt-2">
                      {formatCurrency(displayedBalanceBreakdown?.mobile.available ?? dashboard.paymentBalances.mobile)}
                    </p>
                    <p className="mt-1 text-[10px] text-emerald-400">Disponible</p>
                    <p className="mt-1 text-[10px] text-muted-foreground">Non disponible : {formatCurrency(displayedBalanceBreakdown?.mobile.unavailable ?? 0)}</p>

                    <div className="mt-2 h-1.5 rounded-full bg-border overflow-hidden">
                      <div
                        className="h-full bg-violet-500"
                        style={{
                          width: `${((displayedBalanceBreakdown?.mobile.available ?? dashboard.paymentBalances.mobile) /
                            (availablePaymentTotal || 1)) *
                            100
                            }%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Stat cards 2×2 */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <StatCard
              label="Entrées totales"
              value={formatCurrency(dashboard.totals.income)}
              icon={TrendingUp}
              variant="income"
              hint="Encaissements cumules"
              delay={40}
            />
            <StatCard
              label="Sorties totales"
              value={formatCurrency(dashboard.totals.expense)}
              icon={TrendingDown}
              variant="expense"
              hint="Sorties cumulées"
              delay={90}
            />
            <StatCard
              label="Prets en cours"
              value={formatCurrency(dashboard.totals.activeLoans)}
              icon={CreditCard}
              variant="loan"
              hint={`${dashboard.totals.activeLoanCount} prets actifs`}
              delay={140}
            />
            <StatCard
              label="A recuperer"
              value={formatCurrency(dashboard.totals.toRecoverLoans)}
              icon={HandCoins}
              variant="invest"
              hint={`${dashboard.totals.toRecoverLoanCount} prets accordes`}
              delay={190}
            />
          </div>
        </div>

        {/* ── Charts Row ── */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">

          {/* Area chart — Entrées vs Sorties */}
          <div className="stat-card lg:col-span-2">
            <div className="mb-4 flex items-center justify-between">
              <p
                className="font-display font-semibold"
                style={{ color: "hsl(var(--foreground))" }}
              >
                Entrées &amp; Sorties
              </p>
              <span className="badge-info">Tendance mensuelle</span>
            </div>
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={dashboard.monthlyData}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(158,64%,52%)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(158,64%,52%)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorDep" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(351,75%,58%)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(351,75%,58%)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(224,22%,18%)" />
                <XAxis
                  dataKey="month"
                  tick={{ fill: "hsl(217,14%,55%)", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "hsl(217,14%,55%)", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  domain={[0, "dataMax"]}
                  tickFormatter={(value) => `${value / 1000}k`}
                />
                <Tooltip
                  {...CustomTooltipStyle}
                  formatter={(value: number) => formatCurrency(value)}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Area
                  type="monotone"
                  dataKey="revenus"
                  name="Entrées"
                  stroke="hsl(158,64%,52%)"
                  fill="url(#colorRev)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="depenses"
                  name="Sorties"
                  stroke="hsl(351,75%,58%)"
                  fill="url(#colorDep)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Pie chart — Sorties par catégorie */}
          <div className="stat-card">
            <div className="mb-4 flex items-center justify-between">
              <p
                className="font-display font-semibold"
                style={{ color: "hsl(var(--foreground))" }}
              >
                Sorties par catégorie
              </p>
              <span className="badge-warning">
                {dashboard.expensesByCategory.length} postes
              </span>
            </div>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={dashboard.expensesByCategory}
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={78}
                  dataKey="value"
                  paddingAngle={3}
                >
                  {dashboard.expensesByCategory.map((entry, index) => (
                    <Cell
                      key={entry.id}
                      fill={entry.color || CHART_COLORS[index % CHART_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  {...CustomTooltipStyle}
                  labelStyle={{ color: "hsl(158, 64%, 52%)" }}
                  itemStyle={{ color: "hsl(263, 70%, 75%)" }}
                  formatter={(value: number) => formatCurrency(value)}
                />
              </PieChart>
            </ResponsiveContainer>

            {/* Category list with % share */}
            <div className="mt-3 space-y-2">
              {dashboard.expensesByCategory.slice(0, 5).map((category, index) => {
                const total = dashboard.totals.expense;
                const pct =
                  total > 0 ? Math.round((category.value / total) * 100) : 0;
                return (
                  <div key={category.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <div
                          className="h-2 w-2 rounded-full"
                          style={{
                            background:
                              category.color ||
                              CHART_COLORS[index % CHART_COLORS.length],
                          }}
                        />
                        <span style={{ color: "hsl(var(--muted-foreground))" }}>
                          {category.icon || ""} {category.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className="text-[10px]"
                          style={{ color: "hsl(var(--muted-foreground))" }}
                        >
                          {pct}%
                        </span>
                        <span
                          className="font-medium"
                          style={{ color: "hsl(var(--foreground))" }}
                        >
                          {formatCurrency(category.value)}
                        </span>
                      </div>
                    </div>
                    {/* mini progress bar per category */}
                    <div
                      className="h-1 overflow-hidden rounded-full"
                      style={{ background: "hsl(var(--border))" }}
                    >
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{
                          width: `${pct}%`,
                          background:
                            category.color ||
                            CHART_COLORS[index % CHART_COLORS.length],
                          opacity: 0.75,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

          {/* ── Transactions + Loans ── */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.1fr_0.9fr]">

          {/* Recent transactions */}
          <div className="stat-card">
            <div className="mb-4 flex items-center justify-between">
              <p
                className="font-display font-semibold"
                style={{ color: "hsl(var(--foreground))" }}
              >
                Transactions récentes
              </p>
              <span className="badge-info">{recentActions.length} lignes</span>
            </div>
            <div className="space-y-2">
              {recentActions.length ? (
                recentActions.map((tx, index) => {
                  const isIncome = tx.kind === "income";
                  const isExpense = tx.kind === "expense";
                  const isLoan = tx.kind === "loan";
                  const isLoanPayment = tx.kind === "loanPayment";
                  const isInvestment = tx.kind === "investment";

                  let investmentSign = "";
                  if (tx.kind === "investment" && selectedActivityId) {
                    if (tx.toActivityId === selectedActivityId) {
                      investmentSign = "+";
                    } else if (tx.fromActivityId === selectedActivityId) {
                      investmentSign = "-";
                    }
                  }

                  const isPositive =
                    isIncome ||
                    (isLoan && tx.direction !== "LENT") ||
                    (isLoanPayment && tx.direction === "LENT") ||
                    (isInvestment && investmentSign === "+");
                  const isNegative =
                    isExpense ||
                    (isLoan && tx.direction === "LENT") ||
                    (isLoanPayment && tx.direction !== "LENT") ||
                    (isInvestment && investmentSign === "-");

                  const accentColor = isPositive
                    ? "hsl(var(--primary) / 0.6)"
                    : isNegative
                      ? "hsl(var(--destructive) / 0.6)"
                      : "hsl(var(--purple) / 0.6)";

                  const pillBg = isPositive
                    ? "hsl(var(--primary-dim))"
                    : isNegative
                      ? "hsl(var(--destructive-dim))"
                      : "hsl(var(--purple-dim))";

                  const pillFg = isPositive
                    ? "hsl(var(--primary))"
                    : isNegative
                      ? "hsl(var(--destructive))"
                      : "hsl(var(--purple))";

                  const iconBg = pillBg;

                  let title = "";
                  let subtitle = "";
                  if (tx.kind === "loanPayment") {
                    title = `Paiement prêt · ${tx.lenderName}`;
                    subtitle = `${formatDate(tx.date)} · ${tx.activityName || "-"}${tx.note ? ` · ${tx.note}` : ""}`;
                  } else if (tx.kind === "income") {
                    title = tx.description || "Entrée";
                    subtitle = `${formatDate(tx.date)} · ${tx.activityName || tx.categoryName || "-"}`;
                  } else if (tx.kind === "expense") {
                    title = tx.description || "Sortie";
                    subtitle = `${formatDate(tx.date)} · ${tx.activityName || tx.categoryName || "-"}`;
                  } else if (tx.kind === "loan") {
                    title = `${tx.direction === "LENT" ? "Prêt accordé" : "Emprunt"} · ${tx.lenderName}`;
                    subtitle = `${formatDate(tx.date)} · ${tx.activityName || "-"}`;
                  } else {
                    title = `Transfert · ${tx.fromActivityName || "-"} → ${tx.toActivityName || "-"}`;
                    subtitle = `${formatDate(tx.date)} · ${tx.fromActivityName || "-"} → ${tx.toActivityName || "-"}`;
                  }

                  return (
                    <div
                      key={`${tx.kind}-${tx.id}`}
                      className="flex items-center justify-between rounded-xl border px-3 py-3 transition-all duration-300 hover:-translate-y-0.5"
                      style={{
                        borderColor: "hsl(var(--border) / 0.6)",
                        background: "hsl(var(--background) / 0.18)",
                        animationDelay: `${index * 50}ms`,
                        borderLeftWidth: "3px",
                        borderLeftColor: accentColor,
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-sm"
                          style={{
                            background: iconBg,
                          }}
                        >
                          {tx.kind === "income" || tx.kind === "expense" ? (
                            tx.categoryIcon || (isIncome ? "$$" : "--")
                          ) : tx.kind === "loan" || tx.kind === "loanPayment" ? (
                            <CreditCard size={16} style={{ color: pillFg }} />
                          ) : (
                            <ArrowLeftRight size={16} style={{ color: pillFg }} />
                          )}
                        </div>
                        <div>
                          <p
                            className="text-sm font-medium"
                            style={{ color: "hsl(var(--foreground))" }}
                          >
                            {title}
                          </p>
                          <p
                            className="text-xs"
                            style={{ color: "hsl(var(--muted-foreground))" }}
                          >
                            {subtitle}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <span
                          className="text-sm font-semibold"
                          style={{
                            color: pillFg,
                          }}
                        >
                          {tx.kind === "income"
                            ? "+"
                            : tx.kind === "expense"
                              ? "-"
                              : tx.kind === "loan"
                                ? tx.direction === "LENT"
                                  ? "-"
                                  : "+"
                                : tx.kind === "loanPayment"
                                  ? tx.direction === "LENT"
                                    ? "+"
                                    : "-"
                                : investmentSign}
                          {formatCurrency(tx.amount)}
                        </span>
                        <span
                          className="rounded-full px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wide"
                          style={{
                            background: pillBg,
                            color: pillFg,
                          }}
                        >
                          {tx.kind === "income"
                            ? "Entrée"
                            : tx.kind === "expense"
                              ? "Sortie"
                              : tx.kind === "loan"
                                ? "Prêt"
                                : tx.kind === "loanPayment"
                                  ? "Paiement"
                                : "Invest."}
                        </span>
                      </div>
                    </div>
                  );
                })
              ) : (
                <p
                  className="text-sm"
                  style={{ color: "hsl(var(--muted-foreground))" }}
                >
                  Aucune transaction recente.
                </p>
              )}
            </div>
          </div>

          {/* Right column: loans + analyse du solde */}
          <div className="space-y-4">

            {/* Emprunts et récupérations */}
            <div className="stat-card">
              <div className="mb-4 flex items-center justify-between">
                <p
                  className="font-display font-semibold"
                  style={{ color: "hsl(var(--foreground))" }}
                >
                  Emprunts et récupérations
                </p>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {/* Active loans */}
                <div
                  className="rounded-xl border p-4"
                  style={{
                    borderColor: "hsl(var(--warning-dim))",
                    background: "hsl(var(--warning-dim) / 0.08)",
                  }}
                >
                  <div className="mb-3 flex items-center justify-between">
                    <p
                      className="text-sm font-medium"
                      style={{ color: "hsl(var(--foreground))" }}
                    >
                      Prêts actifs
                    </p>
                    <span className="badge-warning">{activeLoans.length}</span>
                  </div>
                  <div className="space-y-3">
                    {activeLoans.length ? (
                      activeLoans.map((loan) => {
                        const pct =
                          loan.totalAmount > 0
                            ? Math.round(
                              ((loan.totalAmount - loan.remainingAmount) /
                                loan.totalAmount) *
                              100,
                            )
                            : 0;
                        return (
                          <div key={loan.id}>
                            <div className="mb-1 flex justify-between text-sm">
                              <span style={{ color: "hsl(var(--foreground))" }}>
                                {loan.lenderName}
                              </span>
                              <span style={{ color: "hsl(var(--warning))" }}>
                                {formatCurrency(loan.remainingAmount)}
                              </span>
                            </div>
                            <div
                              className="h-1.5 overflow-hidden rounded-full"
                              style={{ background: "hsl(var(--border))" }}
                            >
                              <div
                                className="h-full rounded-full transition-all duration-700"
                                style={{
                                  width: `${pct}%`,
                                  background: "var(--gradient-warning)",
                                }}
                              />
                            </div>
                            <p
                              className="mt-0.5 text-[10px]"
                              style={{ color: "hsl(var(--muted-foreground))" }}
                            >
                              {pct}% remboursé
                            </p>
                          </div>
                        );
                      })
                    ) : (
                      <p
                        className="text-xs"
                        style={{ color: "hsl(var(--muted-foreground))" }}
                      >
                        Aucun prêt actif.
                      </p>
                    )}
                  </div>
                </div>

                {/* To recover */}
                <div
                  className="rounded-xl border p-4"
                  style={{
                    borderColor: "hsl(var(--purple-dim))",
                    background: "hsl(var(--purple-dim) / 0.08)",
                  }}
                >
                  <div className="mb-3 flex items-center justify-between">
                    <p
                      className="text-sm font-medium"
                      style={{ color: "hsl(var(--foreground))" }}
                    >
                      À récupérer
                    </p>
                    <span className="badge-purple">{toRecoverLoans.length}</span>
                  </div>
                  <div className="space-y-3">
                    {toRecoverLoans.length ? (
                      toRecoverLoans.map((loan) => {
                        const pct =
                          loan.totalAmount > 0
                            ? Math.round(
                              ((loan.totalAmount - loan.remainingAmount) /
                                loan.totalAmount) *
                              100,
                            )
                            : 0;
                        return (
                          <div key={`recover-${loan.id}`}>
                            <div className="mb-1 flex justify-between text-sm">
                              <span style={{ color: "hsl(var(--foreground))" }}>
                                {loan.lenderName}
                              </span>
                              <span style={{ color: "hsl(var(--purple))" }}>
                                {formatCurrency(loan.remainingAmount)}
                              </span>
                            </div>
                            <div
                              className="h-1.5 overflow-hidden rounded-full"
                              style={{ background: "hsl(var(--border))" }}
                            >
                              <div
                                className="h-full rounded-full transition-all duration-700"
                                style={{
                                  width: `${pct}%`,
                                  background: "var(--gradient-purple)",
                                }}
                              />
                            </div>
                            <p
                              className="mt-0.5 text-[10px]"
                              style={{ color: "hsl(var(--muted-foreground))" }}
                            >
                              {pct}% récupéré
                            </p>
                          </div>
                        );
                      })
                    ) : (
                      <p
                        className="text-xs"
                        style={{ color: "hsl(var(--muted-foreground))" }}
                      >
                        Aucun montant à récupérer.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── Répartition des activités ── */}
        {isAllActivitiesSelected && (
        <div className="stat-card">
          <div className="mb-4 flex items-center justify-between">
            <p className="font-display font-semibold text-foreground">
              Répartition des activités
            </p>
            <span className="badge-info">Vue cartes</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
            {dashboard.activities.map((activity) => {
              const isPositive = activity.netAvailable >= 0;
              const netInvest =
                activity.receivedInvestment - activity.sentInvestment;

              const margin = activity.income - activity.expense;
              const activityBalanceDetails = balanceOverview?.activities.find(
                (entry) => entry.activityId === activity.activityId,
              )?.balances;
              const availableActivityBalance = activityBalanceDetails
                ? activityBalanceDetails.cash.available + activityBalanceDetails.card.available + activityBalanceDetails.mobile.available
                : activity.netAvailable;
              const unavailableActivityBalance = activityBalanceDetails
                ? activityBalanceDetails.cash.unavailable + activityBalanceDetails.card.unavailable + activityBalanceDetails.mobile.unavailable
                : 0;
              return (
                <div
                  key={activity.activityId}
                  className="rounded-xl border border-border/60 bg-card/40 p-4 transition hover:bg-muted/25 hover:shadow-lg"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start gap-2 min-w-0">
                        <ActivityIcon
                          size={14}
                          className="mt-0.5 text-muted-foreground shrink-0"
                        />
                        <p className="text-sm font-medium leading-snug line-clamp-2 sm:line-clamp-1 break-words">
                          {activity.name}
                        </p>
                      </div>
                      <div className="mt-1">
                        <span
                          className={
                            ACTIVITY_TYPE_COLORS[activity.type] || "badge-income"
                          }
                        >
                          {ACTIVITY_TYPE_LABELS[activity.type] || activity.type}
                        </span>
                      </div>

                    <div className="mt-3 grid grid-cols-2 sm:grid-cols-1 gap-2 text-[11px]">
                      <div className="flex items-center justify-between gap-2 rounded-md bg-muted/20 px-2 py-1">
                        <span className="text-muted-foreground">Entrées</span>
                        <span className="font-medium">
                          {formatCurrency(activity.income)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 rounded-md bg-muted/20 px-2 py-1">
                        <span className="text-muted-foreground">Sorties</span>
                        <span className="font-medium">
                          {formatCurrency(activity.expense)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 rounded-md bg-muted/20 px-2 py-1">
                        <span className="text-muted-foreground">
                          Invest. recus
                        </span>
                        <span className="font-medium">
                          {formatCurrency(activity.receivedInvestment)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 rounded-md bg-muted/20 px-2 py-1">
                        <span className="text-muted-foreground">
                          Invest. envoyes
                        </span>
                        <span className="font-medium">
                          {formatCurrency(activity.sentInvestment)}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <span
                        className={margin >= 0 ? "badge-income" : "badge-expense"}
                      >
                        Marge {formatCurrency(margin)}
                      </span>
                      {netInvest !== 0 && (
                        <span className="badge-info">
                          Net invest {formatCurrency(netInvest)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* RIGHT: values */}
                  <div className="sm:text-right sm:w-[120px] sm:shrink-0">
                    <p
                      className={`text-sm font-semibold ${isPositive ? "text-primary" : "text-destructive"
                        }`}
                    >
                      {formatCurrency(availableActivityBalance)}
                    </p>
                    <p className="text-[10px] text-muted-foreground">Disponible</p>

                    <p className="text-[10px] text-muted-foreground">
                      Non disponible : {formatCurrency(unavailableActivityBalance)}
                    </p>
                  </div>
                </div>
                </div>
              );
            })}
          </div>
        </div>
        )}
      </div>
    </div>
  );
}

