import { cn } from "@/components/ui";
import type { paymentSummary } from "@/lib/payment-status";

const badges = {
  paid: { label: "Paid", tone: "text-emerald-800" },
  partial: { label: "Part paid", tone: "text-brand-ink" },
  unpaid: { label: "Unpaid", tone: "text-zinc-700" },
  overdue: { label: "Overdue", tone: "text-red-800" },
  draft: { label: "Draft", tone: "text-zinc-600" },
};

export function PaymentBadge({ status, isOverdue }: Pick<ReturnType<typeof paymentSummary>, "status" | "isOverdue">) {
  const { label, tone } = badges[isOverdue ? "overdue" : status ?? "draft"];
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs leading-4 font-medium", tone)}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {label}
    </span>
  );
}
