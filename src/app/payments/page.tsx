import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ButtonLink, PageHeader, cn } from "@/components/ui";
import { formatDate } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { routes } from "@/lib/routes";
import { listPaymentActivity } from "@/server/payments";

export const metadata: Metadata = { title: "Payments" };

export default async function PaymentsPage() {
  await connection();
  const payments = listPaymentActivity();

  return (
    <>
      <PageHeader title="Payments" />
      <section aria-label="Payment activity">
        {payments.length ? (
          <table className="ledger-table">
            <thead className="text-left">
              <tr>
                <th scope="col" className="w-[36%] lg:w-[27%]">Invoice</th>
                <th scope="col" className="w-[30%] lg:w-[18%]">Received</th>
                <th scope="col" className="hidden w-[27%] lg:table-cell">Method</th>
                <th scope="col" className="w-[34%] text-right lg:w-[28%]">Amount</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((payment) => (
                <tr key={payment.id}>
                  <td className="wrap-anywhere">
                    <Link href={routes.invoice(payment.invoiceId)} className="rounded-sm font-medium hover:text-brand-ink hover:underline">
                      {payment.clientName}
                      <span className="sr-only">, {payment.invoiceNumber ?? "draft invoice"}</span>
                    </Link>
                    <p className="mt-0.5 text-xs text-zinc-600">{payment.invoiceNumber ?? "Unnumbered"}</p>
                  </td>
                  <td className="text-zinc-700">
                    {formatDate(payment.receivedOn)}
                    <p className="mt-0.5 text-xs text-zinc-600 lg:hidden">{payment.method}</p>
                  </td>
                  <td className="hidden wrap-anywhere lg:table-cell">
                    {payment.method}
                    {payment.reference ? <p className="mt-0.5 text-xs text-zinc-600">{payment.reference}</p> : null}
                  </td>
                  <td className={cn(
                    "text-right font-medium wrap-anywhere tabular-nums",
                    payment.voidedAt && "text-zinc-600",
                  )}>
                    {formatMoney(payment.amountCents, payment.currency).replaceAll("\u00a0", " ")}
                    {payment.voidedAt ? <p className="mt-0.5 text-xs text-zinc-600">Voided</p> : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="border-t border-zinc-200 py-8">
            <p className="font-semibold">No payments yet</p>
            <p className="mt-1 text-sm text-zinc-600">Open a posted invoice to record a payment.</p>
            <ButtonLink href={routes.invoices} className="mt-5">View invoices</ButtonLink>
          </div>
        )}
      </section>
    </>
  );
}
