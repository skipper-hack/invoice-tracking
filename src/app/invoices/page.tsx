import Link from "next/link";
import { connection } from "next/server";
import { ButtonLink, PageHeader, cn } from "@/components/ui";
import { getDb } from "@/db";
import { formatDate, todayIso } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { paymentSummary } from "@/lib/payment-status";
import { routes } from "@/lib/routes";
import { listInvoices } from "@/server/invoices";
import { getSettings } from "@/server/settings";
import { PaymentBadge } from "./_components/payment-badge";
import { SettingsReminder } from "./_components/settings-reminder";

type Props = { searchParams: Promise<{ status?: string | string[] }> };

const filters = [
  { value: "all", label: "All invoices" },
  { value: "outstanding", label: "Outstanding" },
  { value: "overdue", label: "Overdue" },
  { value: "paid", label: "Paid" },
  { value: "draft", label: "Drafts" },
  { value: "posted", label: "Posted" },
] as const;

const overview = [
  { key: "outstanding", label: "Outstanding" },
  { key: "overdue", label: "Overdue" },
  { key: "received", label: "Received" },
] as const;

const headings = [
  { label: "Client", width: "w-[40%] sm:w-[27%]" },
  { label: "Invoice", width: "hidden w-[19%] lg:table-cell" },
  { label: "Due date", width: "hidden w-[14%] xl:table-cell" },
  { label: "Status", width: "w-[27%] sm:w-[14%]" },
  { label: "Invoice total", width: "hidden w-[13%] text-right sm:table-cell" },
  { label: "Balance", width: "w-[33%] text-right sm:w-[13%]" },
];

export default async function InvoicesPage({ searchParams }: Props) {
  const { status } = await searchParams;
  const filter = filters.find(({ value }) => value === status)?.value ?? "all";
  const title = filter === "draft" ? "Draft invoices" : filter === "overdue" ? "Overdue invoices" : "Invoices";
  await connection();
  const today = todayIso();
  const invoices = getDb().transaction((tx) => listInvoices({}, tx)).map((invoice) => ({
    ...invoice,
    payment: paymentSummary(invoice, invoice.paidCents, today),
  }));
  const settings = getSettings();

  const totals = new Map<string, { outstanding: number; received: number; overdue: number }>();
  for (const invoice of invoices) {
    if (invoice.status === "draft") continue;
    const amounts = totals.get(invoice.currency) ?? { outstanding: 0, received: 0, overdue: 0 };
    amounts.outstanding += invoice.payment.balanceCents;
    amounts.received += invoice.payment.paidCents;
    if (invoice.payment.isOverdue) amounts.overdue += invoice.payment.balanceCents;
    totals.set(invoice.currency, amounts);
  }
  if (totals.size === 0) totals.set(settings.currency, { outstanding: 0, received: 0, overdue: 0 });
  const currencies = Array.from(totals.entries()).sort(([left], [right]) => left.localeCompare(right));

  const visibleInvoices = invoices.filter((invoice) => {
    switch (filter) {
      case "draft":
      case "posted":
        return invoice.status === filter;
      case "outstanding":
        return invoice.status === "posted" && invoice.payment.balanceCents > 0;
      case "overdue":
        return invoice.payment.isOverdue;
      case "paid":
        return invoice.payment.status === "paid";
      default:
        return true;
    }
  });

  return (
    <>
      <PageHeader
        title={title}
        actions={
          <ButtonLink href={routes.newInvoice} variant="primary">
            New invoice
          </ButtonLink>
        }
      />

      {settings.fullName ? null : <SettingsReminder />}

      <section aria-label="Payment overview" className="mb-5 border-y border-zinc-200 py-3.5 sm:mb-6 sm:py-4">
        <dl className="grid max-w-2xl grid-cols-3 gap-x-3 sm:gap-x-8">
          {overview.map(({ key, label }) => (
            <div key={key} className="min-w-0">
              <dt className="text-xs font-medium text-zinc-600 sm:text-sm">{label}</dt>
              {currencies.map(([currency, amounts]) => (
                <dd key={currency} className={cn(
                  "mt-0.5 text-sm font-semibold wrap-anywhere tabular-nums sm:text-lg",
                  key === "overdue" && amounts[key] > 0 && "text-red-800",
                )}>
                  {formatMoney(amounts[key], currency).replaceAll("\u00a0", " ")}
                </dd>
              ))}
            </div>
          ))}
        </dl>
      </section>

      <section aria-label="Invoice register">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <nav aria-label="Filter invoices" className="flex flex-wrap gap-x-4 sm:gap-x-6">
            {filters.filter(({ value }) => value !== "overdue" && value !== "draft").map(({ value, label }) => (
              <Link
                key={value}
                href={value === "all" ? routes.invoices : `${routes.invoices}?status=${value}`}
                aria-current={filter === value ? "page" : undefined}
                className={cn(
                  "relative -mb-px flex min-h-11 items-center border-b-2 text-sm transition-colors",
                  filter === value
                    ? "border-brand font-semibold text-brand-ink"
                    : "border-transparent text-zinc-600 hover:text-zinc-900",
                )}
              >
                {label}
              </Link>
            ))}
          </nav>
          <p className="hidden text-xs text-zinc-600 tabular-nums sm:block">
            {visibleInvoices.length} {visibleInvoices.length === 1 ? "invoice" : "invoices"}
          </p>
        </div>

        {visibleInvoices.length === 0 ? (
          <div className="border-t border-zinc-200 py-8">
            <p className="font-semibold">{invoices.length ? "No invoices match this filter" : "No invoices yet"}</p>
            <p className="mt-1 text-sm text-zinc-600">
              {invoices.length ? "Choose another filter to see more invoices." : "Create a draft to start billing a client."}
            </p>
            <ButtonLink href={invoices.length ? routes.invoices : routes.newInvoice} className="mt-5">
              {invoices.length ? "View all invoices" : "Create an invoice"}
            </ButtonLink>
          </div>
        ) : (
          <table className="ledger-table">
            <thead className="text-left">
              <tr>
                {headings.map(({ label, width }) => (
                  <th scope="col" key={label} className={width}>
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibleInvoices.map((invoice) => (
                <tr key={invoice.id}>
                  <td>
                    <Link href={routes.invoice(invoice.id)} className="inline-block rounded-sm font-medium wrap-anywhere hover:text-brand-ink hover:underline">
                      {invoice.clientName}
                      <span className="sr-only">, {invoice.number ?? "draft invoice"}</span>
                    </Link>
                    <span className="mt-0.5 block text-xs wrap-anywhere text-zinc-600 lg:hidden">
                      {invoice.number ?? "Unnumbered"}
                    </span>
                  </td>
                  <td className="hidden wrap-anywhere lg:table-cell">
                    <span>{invoice.number ?? "Unnumbered"}</span>
                    <span className="mt-0.5 block text-xs text-zinc-600">{formatDate(invoice.issueDate)}</span>
                  </td>
                  <td className={cn("hidden xl:table-cell", invoice.payment.isOverdue ? "text-red-800" : "text-zinc-600")}>
                    {invoice.dueDate ? formatDate(invoice.dueDate) : "—"}
                  </td>
                  <td><PaymentBadge {...invoice.payment} /></td>
                  <td className="hidden text-right wrap-anywhere text-zinc-600 tabular-nums sm:table-cell">
                    {formatMoney(invoice.totalCents, invoice.currency).replaceAll("\u00a0", " ")}
                  </td>
                  <td className="text-right font-medium wrap-anywhere tabular-nums">
                    {invoice.status === "draft" ? "—" : formatMoney(invoice.payment.balanceCents, invoice.currency).replaceAll("\u00a0", " ")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
