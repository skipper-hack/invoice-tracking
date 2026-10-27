import { cn } from "@/components/ui";
import type { paymentSummary } from "@/lib/payment-status";

const badges = {
  paid: { label: "Paid", tone: "bg-emerald-50 text-emerald-800" },
  partial: { label: "Part paid", tone: "bg-brand-soft text-brand-ink" },
  unpaid: { label: "Unpaid", tone: "bg-zinc-100 text-zinc-700" },
  overdue: { label: "Overdue", tone: "bg-red-50 text-red-800" },
  draft: { label: "Draft", tone: "bg-amber-50 text-amber-900" },
};

export function PaymentBadge({ status, isOverdue }: Pick<ReturnType<typeof paymentSummary>, "status" | "isOverdue">) {
  const { label, tone } = badges[isOverdue ? "overdue" : status ?? "draft"];
  return (
    <span className={cn("inline-flex min-w-max items-center gap-1.5 rounded-full px-2.5 py-1 text-xs leading-4 font-medium", tone)}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {label}
    </span>
  );
}
