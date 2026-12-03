import { useEffect, useMemo, useState } from "react";
import { Sparkles } from "lucide-react";
import FormDialog from "@/components/dialogs/FormDialog";
import FormFieldInput from "@/components/dialogs/FormField";
import SelectField from "@/components/dialogs/SelectField";
import ActionConfirmDialog from "@/components/dialogs/ActionConfirmDialog";
import CategoryForm from "@/components/forms/CategoryForm";
import { formatCurrency, type Activity, type Category, type Expense, type PaymentType } from "@/data/staticData";
import type { ExpensePayload } from "@/api/expenseApi";
import type { CategoryPayload } from "@/api/categoryApi";
import { toast } from "@/hooks/use-toast";
import { useCategorySuggestion } from "@/hooks/useCategorySuggestion";
import { useExpenseAutofill } from "@/hooks/useExpenseAutofill";
import AutofillDescriptionField, { type AutofillOption } from "@/components/forms/AutofillDescriptionField";

const PAYMENT_LABELS: Record<PaymentType, string> = {
  CARD: "Carte",
  CASH: "Especes",
  MOBILE: "Compte mobile",
};

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  expense?: Expense | null;
  activities: Activity[];
  lockedActivityId?: string | null;
  activityNetById?: Record<string, number>;
  categories: Category[];
  onCreate: (payload: ExpensePayload) => Promise<void>;
  onUpdate: (id: string, payload: ExpensePayload) => Promise<void>;
  onCreateCategory?: (payload: CategoryPayload) => Promise<Category>;
}

interface OverBudgetConfirmState {
  payload: ExpensePayload;
  activityName: string;
  availableBudget: number;
  requestedAmount: number;
}

function suggestionTitle(source: "HISTORY" | "MODEL", modelAccuracy: number | null | undefined): string {
  if (source === "HISTORY") return "D'après vos sorties précédentes";
  if (modelAccuracy == null) return "Modèle Pilgo Intelligence";
  return `Modèle Pilgo Intelligence (précision ${Math.round(modelAccuracy * 100)} %)`;
}

export default function ExpenseForm({
  open,
  onOpenChange,
  expense,
  activities,
  lockedActivityId = null,
  activityNetById = {},
  categories,
  onCreate,
  onUpdate,
  onCreateCategory,
}: Props) {
  const isEdit = Boolean(expense);
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [paymentType, setPaymentType] = useState<"CARD" | "CASH" | "MOBILE">("CARD");
  const [categoryId, setCategoryId] = useState("none");
  const [activityId, setActivityId] = useState("none");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [overBudgetConfirm, setOverBudgetConfirm] = useState<OverBudgetConfirmState | null>(null);
  const [categoryFormOpen, setCategoryFormOpen] = useState(false);
  // Once the user picks a category themselves, stop suggesting.
  const [categoryTouched, setCategoryTouched] = useState(false);

  const parsedAmountForSuggestion = Number(amount);
  const suggestion = useCategorySuggestion(
    {
      description,
      amount: Number.isFinite(parsedAmountForSuggestion) && parsedAmountForSuggestion > 0 ? parsedAmountForSuggestion : undefined,
      paymentType,
      date,
      activityId: activityId === "none" ? undefined : activityId,
    },
    open && !categoryTouched,
  );
  const suggestedCategories = useMemo(
    () =>
      (suggestion.result?.suggestions ?? []).flatMap((item) => {
        const category = categories.find((entry) => entry.id === item.categoryId);
        return category ? [{ ...item, category }] : [];
      }),
    [suggestion.result, categories],
  );
  const modelAccuracy = suggestion.result?.modelAccuracy;

  // Browser-style autofill from past expenses (new expenses only).
  const [autofillOpen, setAutofillOpen] = useState(false);
  const autofillItems = useExpenseAutofill(
    description,
    activityId === "none" ? undefined : activityId,
    open && !isEdit && autofillOpen,
  );
  const autofillOptions = useMemo<AutofillOption[]>(
    () =>
      autofillItems.map((item) => {
        const category = item.categoryId ? categories.find((entry) => entry.id === item.categoryId) : undefined;
        const activity = item.activityId ? activities.find((entry) => entry.id === item.activityId) : undefined;
        const details = [
          category ? `${category.icon || ""} ${category.name}`.trim() : null,
          activity?.name,
          item.paymentType ? PAYMENT_LABELS[item.paymentType] : null,
          item.count > 1 ? `${item.count} fois` : null,
        ].filter(Boolean);
        return {
          key: `${item.description}|${item.activityId ?? ""}`,
          title: item.description,
          value: `-${formatCurrency(item.amount)}`,
          details: details.join(" · "),
        };
      }),
    [autofillItems, categories, activities],
  );

  /** Fills every field from a past expense, except the date. */
  const applyAutofill = (index: number) => {
    const item = autofillItems[index];
    if (!item) return;
    setDescription(item.description);
    setAmount(String(item.amount));
    if (item.paymentType) setPaymentType(item.paymentType);
    if (item.categoryId && categories.some((entry) => entry.id === item.categoryId)) {
      setCategoryId(item.categoryId);
      setCategoryTouched(true);
    }
    if (!lockedActivityId && item.activityId && activities.some((entry) => entry.id === item.activityId)) {
      setActivityId(item.activityId);
    }
    setAutofillOpen(false);
  };

  const catOptions = useMemo(
    () => [{ value: "none", label: "Aucune" }, ...categories.map((category) => ({ value: category.id, label: `${category.icon || ""} ${category.name}`.trim() }))],
    [categories],
  );
  const actOptions = useMemo(
    () => [{ value: "none", label: "Aucune" }, ...activities.map((activity) => ({ value: activity.id, label: activity.name }))],
    [activities],
  );
  const paymentOptions = useMemo(
    () => [
      { value: "CARD", label: "Carte" },
      { value: "CASH", label: "Especes" },
      { value: "MOBILE", label: "Compte mobile" },
    ],
    [],
  );

  useEffect(() => {
    if (!open) {
      return;
    }

    setAmount(expense?.amount ? String(expense.amount) : "");
    setDescription(expense?.description || "");
    setDate(expense?.date ? expense.date.split("T")[0] : new Date().toISOString().split("T")[0]);
    setPaymentType(expense?.paymentType || "CARD");
    setCategoryId(expense?.categoryId || "none");
    setCategoryTouched(Boolean(expense?.categoryId));
    setActivityId(lockedActivityId || expense?.activityId || "none");
    setOverBudgetConfirm(null);
    setAutofillOpen(false);
  }, [expense, lockedActivityId, open]);

  const handleConfirmOverBudget = async () => {
    if (!overBudgetConfirm) {
      return;
    }

    try {
      setIsSubmitting(true);
      await onCreate(overBudgetConfirm.payload);
      onOpenChange(false);
      setOverBudgetConfirm(null);
    } catch (error) {
      console.error("Echec de l'enregistrement de sortie.", error);
      toast({ title: "Erreur", description: error instanceof Error ? error.message : "Impossible d'enregistrer la sortie." });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const parsedAmount = Number(amount);

    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      toast({ title: "Montant invalide", description: "Saisissez un montant superieur a 0." });
      return;
    }
    if (activityId === "none") {
      toast({ title: "Activite requise", description: "Selectionnez une activite avant d'enregistrer la sortie." });
      return;
    }

    const payloadBase = {
      amount: parsedAmount,
      paymentType,
      description: description.trim() || undefined,
      categoryId: categoryId === "none" ? undefined : categoryId,
      activityId,
    };

    const payload: ExpensePayload = {
      ...payloadBase,
      date,
    };

    try {
      setIsSubmitting(true);
      if (isEdit && expense) {
        await onUpdate(expense.id, payload);
      } else {
        if (activityId !== "none") {
          const activityName = activities.find((activity) => activity.id === activityId)?.name || "cette activite";
          const availableBudget = activityNetById[activityId] ?? 0;
          if (parsedAmount > availableBudget) {
            setOverBudgetConfirm({
              payload,
              activityName,
              availableBudget,
              requestedAmount: parsedAmount,
            });
            return;
          }
        }
        await onCreate(payload);
      }
      onOpenChange(false);
    } catch (error) {
      console.error("Echec de l'enregistrement de sortie.", error);
      toast({ title: "Erreur", description: error instanceof Error ? error.message : "Impossible d'enregistrer la sortie." });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <FormDialog
        open={open}
        onOpenChange={onOpenChange}
        title={isEdit ? "Modifier la sortie" : "Nouvelle sortie"}
        onEscapeKeyDown={(event) => {
          // First Escape closes the autofill list, not the whole form.
          if (autofillOpen && autofillOptions.length > 0) {
            event.preventDefault();
            setAutofillOpen(false);
          }
        }}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
        <AutofillDescriptionField
          id="exp-desc"
          label="Description"
          value={description}
          onChange={setDescription}
          placeholder="Ex: Courses semaine"
          options={autofillOptions}
          open={autofillOpen}
          onOpenChange={setAutofillOpen}
          onSelect={applyAutofill}
        />
        <FormFieldInput label="Montant (MGA)" id="exp-amount" type="number" value={amount} onChange={setAmount} placeholder="0.00" required step="0.01" min="0" />
        <FormFieldInput label="Date" id="exp-date" type="date" value={date} onChange={setDate} required />
        <SelectField label="Paiement" value={paymentType} onValueChange={(value) => setPaymentType(value as "CARD" | "CASH" | "MOBILE")} options={paymentOptions} />
        <SelectField
          label="Categorie"
          value={categoryId}
          onValueChange={(value) => {
            setCategoryId(value);
            setCategoryTouched(true);
          }}
          options={catOptions}
          onAddClick={onCreateCategory ? () => setCategoryFormOpen(true) : undefined}
        />
        {!categoryTouched && suggestedCategories.length > 0 && (
          <div className="-mt-2 flex flex-wrap items-center gap-1.5 text-xs" aria-live="polite">
            <span className="flex items-center gap-1" style={{ color: "hsl(var(--muted-foreground))" }}>
              <Sparkles size={12} style={{ color: "hsl(var(--primary))" }} />
              Suggestion :
            </span>
            {suggestedCategories.map((item) => {
              const color = item.category.color || "#8b5cf6";
              return (
                <button
                  key={item.categoryId}
                  type="button"
                  onClick={() => {
                    setCategoryId(item.categoryId);
                    setCategoryTouched(true);
                  }}
                  title={suggestionTitle(item.source, modelAccuracy)}
                  className="rounded-full border px-2 py-0.5 font-medium transition-opacity hover:opacity-80"
                  style={{ borderColor: color + "80", background: color + "20", color }}
                >
                  {`${item.category.icon || ""} ${item.category.name}`.trim()} · {Math.round(item.confidence * 100)} %
                </button>
              );
            })}
          </div>
        )}
        <SelectField label="Activite" value={activityId} onValueChange={setActivityId} options={actOptions} required disabled={Boolean(lockedActivityId)} />
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full py-2.5 rounded-lg text-sm font-medium disabled:opacity-60 disabled:cursor-not-allowed"
          style={{ background: "var(--gradient-danger)", color: "hsl(var(--destructive-foreground))" }}
        >
          {isSubmitting ? "En cours..." : isEdit ? "Enregistrer" : "Ajouter"}
        </button>
        </form>
      </FormDialog>
      <ActionConfirmDialog
        open={Boolean(overBudgetConfirm)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setOverBudgetConfirm(null);
          }
        }}
        title="Budget d'activite insuffisant"
        description={
          overBudgetConfirm
            ? `Le budget disponible de ${overBudgetConfirm.activityName} (${formatCurrency(overBudgetConfirm.availableBudget)}) est inferieur au montant (${formatCurrency(overBudgetConfirm.requestedAmount)}). Voulez-vous continuer ?`
            : ""
        }
        confirmLabel="Continuer"
        onConfirm={handleConfirmOverBudget}
      />
      {onCreateCategory && (
        <CategoryForm
          open={categoryFormOpen}
          onOpenChange={setCategoryFormOpen}
          onCreate={async (payload) => {
            const created = await onCreateCategory(payload);
            setCategoryId(created.id);
            setCategoryTouched(true);
            setCategoryFormOpen(false);
          }}
          onUpdate={async () => {}}
        />
      )}
    </>
  );
}
