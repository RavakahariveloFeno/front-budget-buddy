import { useEffect, useId, useState, type ReactNode } from "react";
import { History } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface AutofillOption {
  key: string;
  title: string;
  /** Right-aligned value (e.g. the amount). */
  value?: ReactNode;
  /** Secondary line (category · activity · payment). */
  details?: ReactNode;
}

interface Props {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  options: AutofillOption[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (index: number) => void;
}

/**
 * Text input with a browser-style autofill list: arrows to move, Enter or a
 * click to fill the form, Escape to dismiss (the dialog must not close on that
 * Escape: see FormDialog's onEscapeKeyDown).
 */
export default function AutofillDescriptionField({ id, label, value, onChange, placeholder, options, open, onOpenChange, onSelect }: Props) {
  const listId = useId();
  const [highlighted, setHighlighted] = useState(-1);
  const visible = open && options.length > 0;

  useEffect(() => {
    setHighlighted(-1);
  }, [options]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" && options.length > 0) {
      event.preventDefault();
      onOpenChange(true);
      setHighlighted((current) => (current + 1) % options.length);
    } else if (event.key === "ArrowUp" && visible) {
      event.preventDefault();
      setHighlighted((current) => (current <= 0 ? options.length - 1 : current - 1));
    } else if (event.key === "Enter" && visible && highlighted >= 0) {
      // Fill the form instead of submitting it.
      event.preventDefault();
      onSelect(highlighted);
    } else if (event.key === "Escape" && visible) {
      onOpenChange(false);
    }
  };

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
        {label}
      </Label>
      <div className="relative">
        <Input
          id={id}
          value={value}
          onChange={(event) => {
            onChange(event.target.value);
            onOpenChange(true);
          }}
          onFocus={() => onOpenChange(true)}
          onBlur={() => onOpenChange(false)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          autoComplete="off"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={visible}
          aria-controls={listId}
          aria-activedescendant={visible && highlighted >= 0 ? `${listId}-${highlighted}` : undefined}
          className="border-border"
          style={{ background: "hsl(var(--input))", color: "hsl(var(--foreground))" }}
        />
        {visible && (
          <ul
            id={listId}
            role="listbox"
            className="absolute left-0 right-0 top-full z-50 mt-1 max-h-64 overflow-y-auto rounded-lg border py-1 shadow-lg"
            style={{ background: "hsl(225, 27%, 12%)", borderColor: "hsl(var(--border))" }}
          >
            {options.map((option, index) => (
              <li
                key={option.key}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={index === highlighted}
                // Keep focus in the input so onBlur does not close the list first.
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => onSelect(index)}
                onMouseEnter={() => setHighlighted(index)}
                className="flex cursor-pointer items-start gap-2 px-3 py-2 text-sm"
                style={{ background: index === highlighted ? "hsl(var(--secondary))" : undefined }}
              >
                <History size={14} className="mt-0.5 flex-shrink-0" style={{ color: "hsl(var(--muted-foreground))" }} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate font-medium" style={{ color: "hsl(var(--foreground))" }}>
                      {option.title}
                    </span>
                    {option.value != null && (
                      <span className="flex-shrink-0 text-xs font-semibold" style={{ color: "hsl(var(--destructive))" }}>
                        {option.value}
                      </span>
                    )}
                  </div>
                  {option.details != null && (
                    <div className="truncate text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
                      {option.details}
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
