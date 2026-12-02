import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, TrendingDown, Pencil, Trash2, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import Header from "@/components/layout/Header";
import { formatCurrency, formatDate } from "@/data/staticData";
import type { Activity, Category, Expense } from "@/data/staticData";
import { getActivities, getActivityStatsByUser } from "@/api/activityApi";
import type { ActivityStats } from "@/api/activityApi";
import { getCategories, createCategory } from "@/api/categoryApi";
import type { CategoryPayload } from "@/api/categoryApi";
import {
  createRecurringExpense,
  createExpense,
  deleteRecurringExpense,
  deleteExpense,
  getExpenseStatistics,
  getRecurringExpenses,
  getExpenses,
  updateRecurringExpense,
  updateExpense,
} from "@/api/expenseApi";
import type { ExpensePayload, ExpenseStatistics, RecurringExpense, RecurringExpensePayload } from "@/api/expenseApi";
import ExpenseForm from "@/components/forms/ExpenseForm";
import CategoryForm from "@/components/forms/CategoryForm";
import DeleteConfirmDialog from "@/components/dialogs/DeleteConfirmDialog";
import { toast } from "@/hooks/use-toast";
import { compareByMostRecent } from "@/lib/recent-sort";
import { useActivityFilterStore } from "@/stores/activityFilterStore";
import FormDialog from "@/components/dialogs/FormDialog";
import FormFieldInput from "@/components/dialogs/FormField";
import SelectField from "@/components/dialogs/SelectField";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

const TABLE_PAGE_SIZE = 10;

const CustomTooltipStyle = {
  contentStyle: { background: "hsl(225, 27%, 12%)", border: "1px solid hsl(224, 22%, 18%)", borderRadius: "8px", fontSize: "12px", color: "hsl(213, 31%, 93%)" },
};

const EMPTY_EXPENSE_STATS: ExpenseStatistics = {
  totalExpenses: 0,
  transactionCount: 0,
  topCategory: null,
  expensesByCategory: [],
};

export default function Expenses() {
  const selectedActivityId = useActivityFilterStore((state) => state.selectedActivityId);
  const [expenseList, setExpenseList] = useState<Expense[]>([]);
  const [expensePage, setExpensePage] = useState(1);
  const [expenseTotal, setExpenseTotal] = useState(0);
  const [expenseSearch, setExpenseSearch] = useState("");
  const [debouncedExpenseSearch, setDebouncedExpenseSearch] = useState("");
  const expenseRequestIdRef = useRef(0);
  const [activityList, setActivityList] = useState<Activity[]>([]);
  const [categoryList, setCategoryList] = useState<Category[]>([]);
  const [expenseStats, setExpenseStats] = useState<ExpenseStatistics>(EMPTY_EXPENSE_STATS);
  const [formOpen, setFormOpen] = useState(false);
  const [editItem, setEditItem] = useState<Expense | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Expense | null>(null);
  const [recurringList, setRecurringList] = useState<RecurringExpense[]>([]);
  const [recurringEditOpen, setRecurringEditOpen] = useState(false);
  const [recurringEditItem, setRecurringEditItem] = useState<RecurringExpense | null>(null);
  const [recurringDeleteOpen, setRecurringDeleteOpen] = useState(false);
  const [recurringDeleteTarget, setRecurringDeleteTarget] = useState<RecurringExpense | null>(null);
  const [recurringAmount, setRecurringAmount] = useState("");
  const [recurringDescription, setRecurringDescription] = useState("");
  const [recurringStartDate, setRecurringStartDate] = useState(new Date().toISOString().split("T")[0]);
  const [recurringEndDate, setRecurringEndDate] = useState("");
  const [recurringFrequency, setRecurringFrequency] = useState<"DAY" | "WEEK" | "MONTH">("MONTH");
  const [recurringPaymentType, setRecurringPaymentType] = useState<"CARD" | "CASH" | "MOBILE">("CARD");
  const [recurringCategoryId, setRecurringCategoryId] = useState("none");
  const [recurringActivityId, setRecurringActivityId] = useState("none");
  const [recurringActive, setRecurringActive] = useState(true);
  const [isRecurringSubmitting, setIsRecurringSubmitting] = useState(false);
  const [activityStatsById, setActivityStatsById] = useState<Record<string, ActivityStats>>({});
  const [recurringCategoryFormOpen, setRecurringCategoryFormOpen] = useState(false);

  const visibleRecurringList = useMemo(
    () => (selectedActivityId ? recurringList.filter((item) => item.activityId === selectedActivityId) : recurringList),
    [recurringList, selectedActivityId],
  );

  const loadExpenses = async () => {
    const requestId = ++expenseRequestIdRef.current;
    try {
      const remoteExpenses = await getExpenses({
        activityId: selectedActivityId ?? undefined,
        page: expensePage,
        limit: TABLE_PAGE_SIZE,
        search: debouncedExpenseSearch,
      });
      if (requestId !== expenseRequestIdRef.current) return;
      setExpenseList(remoteExpenses.items);
      setExpenseTotal(remoteExpenses.total);
    } catch (error) {
      if (requestId !== expenseRequestIdRef.current) return;
      console.error("Impossible de charger les sorties depuis l'API.", error);
      setExpenseList([]);
      setExpenseTotal(0);
    }
  };

  const loadRecurringExpenses = async () => {
    try {
      const data = await getRecurringExpenses();
      setRecurringList(data);
    } catch (error) {
      console.error("Impossible de charger les sorties automatiques.", error);
      setRecurringList([]);
    }
  };

  const refreshExpenseStats = async () => {
    try {
      const stats = await getExpenseStatistics({ activityId: selectedActivityId ?? undefined });
      setExpenseStats(stats);
    } catch (error) {
      console.error("Impossible de charger les statistiques des sorties depuis l'API.", error);
      setExpenseStats(EMPTY_EXPENSE_STATS);
    }
  };

  const refreshActivityStats = async () => {
    try {
      const stats = await getActivityStatsByUser();
      const byId = stats.reduce<Record<string, ActivityStats>>((acc, entry) => {
        acc[entry.activityId] = entry;
        return acc;
      }, {});
      setActivityStatsById(byId);
    } catch (error) {
      console.error("Impossible de charger les statistiques activite depuis l'API.", error);
      setActivityStatsById({});
    }
  };

  useEffect(() => {
    const loadActivities = async () => {
      try {
        const remoteActivities = await getActivities();
        setActivityList(remoteActivities);
      } catch (error) {
        console.error("Impossible de charger les activites depuis l'API.", error);
        setActivityList([]);
      }
    };

    const loadCategories = async () => {
      try {
        const remoteCategories = await getCategories();
        setCategoryList(remoteCategories);
      } catch (error) {
        console.error("Impossible de charger les categories depuis l'API.", error);
        setCategoryList([]);
      }
    };

    loadActivities();
    loadCategories();
    refreshActivityStats();
  }, []);

  useEffect(() => {
    loadRecurringExpenses();
    refreshExpenseStats();
  }, [selectedActivityId]);

  useEffect(() => {
    setExpensePage(1);
  }, [selectedActivityId]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setDebouncedExpenseSearch(expenseSearch.trim()), 300);
    return () => window.clearTimeout(timeoutId);
  }, [expenseSearch]);

  useEffect(() => {
    loadExpenses();
  }, [selectedActivityId, expensePage, debouncedExpenseSearch]);

  const maxCatLabel = expenseStats.topCategory
    ? `${expenseStats.topCategory.icon ? `${expenseStats.topCategory.icon} ` : ""}${expenseStats.topCategory.name}`
    : "-";

  const categoryById = useMemo(() => {
    const map = new Map<string, Category>();
    for (const category of categoryList) {
      map.set(category.id, category);
    }
    return map;
  }, [categoryList]);

  const activityById = useMemo(() => {
    const map = new Map<string, Activity>();
    for (const activity of activityList) {
      map.set(activity.id, activity);
    }
    return map;
  }, [activityList]);

  const activityNetById = useMemo(() => {
    return Object.entries(activityStatsById).reduce<Record<string, number>>((acc, [activityId, stats]) => {
      acc[activityId] = (stats.income ?? 0) - (stats.expense ?? 0) - (stats.sentInvestment ?? 0) + (stats.receivedInvestment ?? 0);
      return acc;
    }, {});
  }, [activityStatsById]);

  const handleEdit = (expense: Expense) => {
    setEditItem(expense);
    setFormOpen(true);
  };
  const handleDelete = (expense: Expense) => {
    setDeleteTarget(expense);
    setDeleteOpen(true);
  };

  const handleCreate = async (payload: ExpensePayload) => {
    const created = await createExpense(payload);
    if (expensePage === 1) {
      await loadExpenses();
    } else {
      setExpensePage(1);
    }
    await refreshExpenseStats();
    await refreshActivityStats();
    toast({ title: "Sortie ajoutée", description: `-${formatCurrency(created.amount)}` });
  };

  const handleCreateRecurring = async (payload: RecurringExpensePayload) => {
    const result = await createRecurringExpense(payload);
    await loadExpenses();
    await loadRecurringExpenses();
    await refreshExpenseStats();
    await refreshActivityStats();
    toast({
      title: "Sortie automatique ajoutée",
      description: `${result.createdOccurrences} occurrence(s) generee(s).`,
    });
  };

  const handleUpdate = async (id: string, payload: ExpensePayload) => {
    const updated = await updateExpense(id, payload);
    await loadExpenses();
    await refreshExpenseStats();
    await refreshActivityStats();
    toast({ title: "Sortie modifiée", description: `-${formatCurrency(updated.amount)}` });
  };

  const confirmDelete = async () => {
    if (!deleteTarget) {
      return;
    }

    try {
      await deleteExpense(deleteTarget.id);
      if (expenseList.length === 1 && expensePage > 1) {
        setExpensePage((page) => page - 1);
      } else {
        await loadExpenses();
      }
      await refreshExpenseStats();
      await refreshActivityStats();
      toast({ title: "Sortie supprimée" });
      setDeleteOpen(false);
      setDeleteTarget(null);
    } catch (error) {
      console.error("Impossible de supprimer la sortie.", error);
      toast({ title: "Erreur", description: "Suppression impossible pour le moment." });
    }
  };

  const handleCreateCategory = async (payload: CategoryPayload) => {
    const created = await createCategory(payload);
    setCategoryList((prev) => [...prev, created]);
    toast({ title: "Catégorie ajoutée", description: created.name });
    return created;
  };

  const frequencyOptions = [
    { value: "DAY", label: "Chaque jour" },
    { value: "WEEK", label: "Chaque semaine" },
    { value: "MONTH", label: "Chaque mois" },
  ];
  const paymentOptions = [
    { value: "CARD", label: "Carte" },
    { value: "CASH", label: "Especes" },
    { value: "MOBILE", label: "Compte mobile" },
  ];

  const getPaymentBadge = (paymentType?: "CARD" | "CASH" | "MOBILE") => {
    if (paymentType === "CARD") {
      return { className: "badge-info text-xs", label: "Carte" };
    }
    if (paymentType === "MOBILE") {
      return { className: "badge-income text-xs", label: "Compte mobile" };
    }
    return { className: "badge-warning text-xs", label: "Cash" };
  };

  const renderPagination = () => {
    const totalPages = Math.max(1, Math.ceil(expenseTotal / TABLE_PAGE_SIZE));
    const start = expenseTotal === 0 ? 0 : (expensePage - 1) * TABLE_PAGE_SIZE + 1;
    const end = Math.min(expenseTotal, expensePage * TABLE_PAGE_SIZE);

    return (
      <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
        <p className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
          {start}-{end} sur {expenseTotal}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setExpensePage((page) => Math.max(1, page - 1))}
            disabled={expensePage <= 1}
            className="flex h-8 items-center gap-1 rounded-md border border-border px-2 text-xs disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ChevronLeft size={14} />
            Precedent
          </button>
          <span className="min-w-16 text-center text-xs font-medium" style={{ color: "hsl(var(--foreground))" }}>
            {expensePage} / {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setExpensePage((page) => Math.min(totalPages, page + 1))}
            disabled={expensePage >= totalPages}
            className="flex h-8 items-center gap-1 rounded-md border border-border px-2 text-xs disabled:cursor-not-allowed disabled:opacity-50"
          >
            Suivant
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
    );
  };

  const handleEditRecurring = (item: RecurringExpense) => {
    setRecurringEditItem(item);
    setRecurringAmount(String(item.amount));
    setRecurringDescription(item.description || "");
    setRecurringStartDate(item.startDate.split("T")[0]);
    setRecurringEndDate(item.endDate ? item.endDate.split("T")[0] : "");
    setRecurringFrequency(item.frequency);
    setRecurringPaymentType(item.paymentType || "CARD");
    setRecurringCategoryId(item.categoryId || "none");
    setRecurringActivityId(selectedActivityId || item.activityId || "none");
    setRecurringActive(item.isActive);
    setRecurringEditOpen(true);
  };

  const submitRecurringUpdate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!recurringEditItem) return;
    const amount = Number(recurringAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      toast({ title: "Montant invalide", description: "Saisissez un montant superieur a 0." });
      return;
    }
    if (recurringEndDate && recurringEndDate < recurringStartDate) {
      toast({ title: "Date invalide", description: "La date de fin doit etre apres la date de debut." });
      return;
    }

    try {
      setIsRecurringSubmitting(true);
      await updateRecurringExpense(recurringEditItem.id, {
        amount,
        paymentType: recurringPaymentType,
        description: recurringDescription.trim() || undefined,
        startDate: recurringStartDate,
        endDate: recurringEndDate || undefined,
        frequency: recurringFrequency,
        categoryId: recurringCategoryId === "none" ? undefined : recurringCategoryId,
        activityId: selectedActivityId ?? (recurringActivityId === "none" ? undefined : recurringActivityId),
        isActive: recurringActive,
      });
      await loadRecurringExpenses();
      await loadExpenses();
      await refreshExpenseStats();
      await refreshActivityStats();
      setRecurringEditOpen(false);
      toast({ title: "Sortie automatique modifiée" });
    } catch (error) {
      console.error("Impossible de modifier la sortie automatique.", error);
      toast({ title: "Erreur", description: error instanceof Error ? error.message : "Modification impossible pour le moment." });
    } finally {
      setIsRecurringSubmitting(false);
    }
  };

  const confirmDeleteRecurring = async () => {
    if (!recurringDeleteTarget) return;
    try {
      await deleteRecurringExpense(recurringDeleteTarget.id);
      await loadRecurringExpenses();
      await refreshActivityStats();
      toast({ title: "Sortie automatique supprimée" });
      setRecurringDeleteOpen(false);
      setRecurringDeleteTarget(null);
    } catch (error) {
      console.error("Impossible de supprimer la sortie automatique.", error);
      toast({ title: "Erreur", description: "Suppression impossible pour le moment." });
    }
  };

  return (
    <div className="animate-fade-in">
      <Header title="Sorties" subtitle="Suivi et analyse de vos sorties" />
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { label: "Total des sorties", value: formatCurrency(expenseStats.totalExpenses), color: "hsl(var(--destructive))", bg: "hsl(var(--destructive-dim))" },
            { label: "Categorie principale", value: maxCatLabel, color: "hsl(var(--warning))", bg: "hsl(var(--warning-dim))" },
            { label: "Nombre transactions", value: expenseStats.transactionCount.toString(), color: "hsl(var(--info))", bg: "hsl(var(--info-dim))" },
          ].map((stat) => (
            <div key={stat.label} className="stat-card flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: stat.bg }}>
                <TrendingDown size={18} style={{ color: stat.color }} />
              </div>
              <div>
                <p className="text-xl font-display font-bold" style={{ color: stat.color }}>
                  {stat.value}
                </p>
                <p className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
                  {stat.label}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="stat-card">
            <p className="font-display font-semibold mb-2" style={{ color: "hsl(var(--foreground))" }}>
              Par categorie
            </p>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={expenseStats.expensesByCategory} cx="50%" cy="50%" outerRadius={80} dataKey="value" paddingAngle={2}>
                  {expenseStats.expensesByCategory.map((entry, index) => (
                    <Cell key={index} fill={entry.color || "#8b5cf6"} />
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
            <div className="space-y-1.5 mt-1">
              {expenseStats.expensesByCategory.map((category) => (
                <div key={category.id} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: category.color || "#8b5cf6" }} />
                    <span style={{ color: "hsl(var(--muted-foreground))" }}>
                      {category.icon ? `${category.icon} ` : ""}
                      {category.name}
                    </span>
                  </div>
                  <span className="font-medium" style={{ color: "hsl(var(--foreground))" }}>
                    {formatCurrency(category.value)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-2 relative">
            <div className="stat-card lg:absolute lg:inset-0 flex flex-col">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <p className="font-display font-semibold" style={{ color: "hsl(var(--foreground))" }}>
                  Toutes les sorties{" "}
                  <span className="text-sm font-normal ml-1" style={{ color: "hsl(var(--muted-foreground))" }}>
                    ({expenseTotal})
                  </span>
                </p>
                <div className="flex min-w-0 items-center gap-2">
                  <div
                    className="flex min-w-0 items-center gap-2 rounded-lg border px-3 py-1.5 sm:w-64"
                    style={{ background: "hsl(var(--secondary))", borderColor: "hsl(var(--border))" }}
                  >
                    <Search size={14} style={{ color: "hsl(var(--muted-foreground))" }} />
                    <input
                      type="search"
                      value={expenseSearch}
                      onChange={(event) => {
                        setExpenseSearch(event.target.value);
                        setExpensePage(1);
                      }}
                      placeholder="Rechercher une sortie..."
                      aria-label="Rechercher dans toutes les sorties"
                      className="w-full bg-transparent text-xs outline-none placeholder:text-muted-foreground"
                      style={{ color: "hsl(var(--foreground))" }}
                    />
                  </div>
                  <button
                    onClick={() => {
                      setEditItem(null);
                      setFormOpen(true);
                    }}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium"
                    style={{ background: "var(--gradient-danger)", color: "hsl(var(--destructive-foreground))" }}
                  >
                    <Plus size={13} /> Ajouter
                  </button>
                </div>
              </div>
              <div
                className="overflow-x-auto overflow-y-auto flex-1 min-h-0 max-h-[60vh] lg:max-h-none"
                style={{ WebkitOverflowScrolling: "touch" }}
              >
                <table className="w-full data-table">
                  <thead className="sticky top-0" style={{ background: "hsl(var(--card))" }}>
                    <tr>
                      <th className="text-left">Date</th>
                      <th className="text-left">Description</th>
                      <th className="text-left">Categorie</th>
                      <th className="text-left">Activite</th>
                      <th className="text-left">Paiement</th>
                      <th className="text-left">Type</th>
                      <th className="text-right">Montant</th>
                      <th className="text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...expenseList]
                      .sort(compareByMostRecent(["createdAt", "date"]))
                      .map((expense) => {
                      const category = expense.categoryId ? categoryById.get(expense.categoryId) : undefined;
                      const activity = expense.activityId ? activityById.get(expense.activityId) : undefined;
                      const paymentBadge = expense.paymentType ? getPaymentBadge(expense.paymentType) : null;
                      return (
                        <tr key={expense.id}>
                          <td style={{ color: "hsl(var(--muted-foreground))" }}>{formatDate(expense.date)}</td>
                          <td style={{ color: "hsl(var(--foreground))" }}>{expense.description || "-"}</td>
                          <td>
                            {category ? (
                              <span className="text-xs font-medium px-2 py-0.5 rounded-full" style={{ background: (category.color || "#8b5cf6") + "30", color: category.color || "#8b5cf6" }}>
                                {category.icon} {category.name}
                              </span>
                            ) : (
                              "-"
                            )}
                          </td>
                          <td>{activity ? <span className="badge-info text-xs">{activity.name}</span> : "-"}</td>
                          <td>
                            {paymentBadge ? (
                              <span className={paymentBadge.className}>{paymentBadge.label}</span>
                            ) : (
                              "-"
                            )}
                          </td>
                          <td>
                            <span className={expense.recurringExpenseId ? "badge-warning text-xs" : "badge-info text-xs"}>
                              {expense.recurringExpenseId ? "Automatique" : "Manuel"}
                            </span>
                          </td>
                          <td className="text-right font-semibold" style={{ color: "hsl(var(--destructive))" }}>
                            -{formatCurrency(expense.amount)}
                          </td>
                          <td className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button onClick={() => handleEdit(expense)} className="w-7 h-7 rounded flex items-center justify-center hover:bg-secondary transition-colors">
                                <Pencil size={12} style={{ color: "hsl(var(--muted-foreground))" }} />
                              </button>
                              <button onClick={() => handleDelete(expense)} className="w-7 h-7 rounded flex items-center justify-center hover:bg-destructive/20 transition-colors">
                                <Trash2 size={12} style={{ color: "hsl(var(--destructive))" }} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {renderPagination()}
            </div>
          </div>
        </div>
      </div>

      <ExpenseForm
        open={formOpen}
        onOpenChange={setFormOpen}
        expense={editItem}
        activities={activityList}
        lockedActivityId={selectedActivityId}
        activityNetById={activityNetById}
        categories={categoryList}
        onCreate={handleCreate}
        onUpdate={handleUpdate}
        onCreateCategory={handleCreateCategory}
      />
      <DeleteConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Supprimer une sortie"
        description={`Supprimer "${deleteTarget?.description || "cette sortie"}" ?`}
        onConfirm={confirmDelete}
      />
      <DeleteConfirmDialog
        open={recurringDeleteOpen}
        onOpenChange={setRecurringDeleteOpen}
        title="Supprimer une sortie automatique"
        description={`Supprimer "${recurringDeleteTarget?.description || "cette regle"}" ?`}
        onConfirm={confirmDeleteRecurring}
      />
      <FormDialog open={recurringEditOpen} onOpenChange={setRecurringEditOpen} title="Modifier une sortie automatique">
        <form onSubmit={submitRecurringUpdate} className="space-y-4">
          <FormFieldInput label="Montant (MGA)" id="rec-exp-amount" type="number" value={recurringAmount} onChange={setRecurringAmount} required step="0.01" min="0" />
          <FormFieldInput label="Description" id="rec-exp-desc" value={recurringDescription} onChange={setRecurringDescription} />
          <FormFieldInput label="Date de debut" id="rec-exp-start" type="date" value={recurringStartDate} onChange={setRecurringStartDate} required />
          <FormFieldInput label="Date de fin (optionnel)" id="rec-exp-end" type="date" value={recurringEndDate} onChange={setRecurringEndDate} />
          <SelectField label="Frequence" value={recurringFrequency} onValueChange={(v) => setRecurringFrequency(v as "DAY" | "WEEK" | "MONTH")} options={frequencyOptions} />
          <SelectField
            label="Paiement"
            value={recurringPaymentType}
            onValueChange={(v) => setRecurringPaymentType(v as "CARD" | "CASH" | "MOBILE")}
            options={paymentOptions}
          />
          <SelectField
            label="Categorie"
            value={recurringCategoryId}
            onValueChange={setRecurringCategoryId}
            options={[{ value: "none", label: "Aucune" }, ...categoryList.map((category) => ({ value: category.id, label: `${category.icon || ""} ${category.name}`.trim() }))]}
            onAddClick={() => setRecurringCategoryFormOpen(true)}
          />
          <SelectField
            label="Activite"
            value={recurringActivityId}
            onValueChange={setRecurringActivityId}
            options={[{ value: "none", label: "Aucune" }, ...activityList.map((activity) => ({ value: activity.id, label: activity.name }))]}
            disabled={Boolean(selectedActivityId)}
          />
          <div className="flex items-center justify-between rounded-lg border border-border p-3">
            <Label className="text-sm" style={{ color: "hsl(var(--foreground))" }}>
              Regle active
            </Label>
            <Switch checked={recurringActive} onCheckedChange={setRecurringActive} />
          </div>
          <button
            type="submit"
            disabled={isRecurringSubmitting}
            className="w-full py-2.5 rounded-lg text-sm font-medium disabled:opacity-60 disabled:cursor-not-allowed"
            style={{ background: "var(--gradient-danger)", color: "hsl(var(--destructive-foreground))" }}
          >
            {isRecurringSubmitting ? "En cours..." : "Enregistrer"}
          </button>
        </form>
      </FormDialog>
      <CategoryForm
        open={recurringCategoryFormOpen}
        onOpenChange={setRecurringCategoryFormOpen}
        onCreate={async (payload) => {
          const created = await handleCreateCategory(payload);
          setRecurringCategoryId(created.id);
          setRecurringCategoryFormOpen(false);
        }}
        onUpdate={async () => {}}
      />
    </div>
  );
}

