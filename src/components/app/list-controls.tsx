import { ArrowDownUpIcon } from "lucide-react";
import clsx from "clsx";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export type Option<T extends string> = { value: T; label: string };

/** A row of pill toggles; one is always selected. */
export function FilterChips<T extends string>({
  label,
  options,
  value,
  counts,
  onChange,
}: {
  label: string;
  options: Option<T>[];
  value: T;
  counts?: Partial<Record<T, number>>;
  onChange: (value: T) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      // Bleeds to the left edge only, so the row never slides under the
      // sort button beside it.
      className="-ml-4 flex gap-2 overflow-x-auto pl-4 [scrollbar-width:none]"
    >
      {options.map((o) => {
        const selected = o.value === value;
        const count = counts?.[o.value];
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(o.value)}
            className={clsx(
              "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm transition",
              selected
                ? "border-accent bg-accent/15 font-medium text-foreground"
                : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            {o.label}
            {count !== undefined ? (
              <span className="text-xs tabular-nums text-muted-foreground">
                {count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

export function SortMenu<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  const current = options.find((o) => o.value === value);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          aria-label={`Sort by ${current?.label ?? ""}`}
          className="h-8 shrink-0 gap-1.5 rounded-full text-muted-foreground"
        >
          <ArrowDownUpIcon className="size-3.5" />
          {/* Icon only on phones, to leave the row to the filter chips. */}
          <span className="hidden sm:inline">{current?.label}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuLabel>Sort by</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={value}
          onValueChange={(v) => onChange(v as T)}
        >
          {options.map((o) => (
            <DropdownMenuRadioItem key={o.value} value={o.value}>
              {o.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
