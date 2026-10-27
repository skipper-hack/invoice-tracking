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
      <PageHeader title="Payments" description="Review recorded and voided payments across all invoices." />
      <section aria-label="Payment activity" className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        {payments.length ? (
          <table className="w-full table-fixed border-collapse text-sm">
            <thead className="bg-zinc-50 text-left text-xs text-zinc-600">
              <tr>
                <th scope="col" className="w-[36%] py-3 pr-2 pl-4 font-medium sm:pl-5 lg:w-[27%]">Invoice</th>
                <th scope="col" className="w-[30%] px-2 py-3 font-medium lg:w-[18%]">Received</th>
                <th scope="col" className="hidden w-[22%] px-2 py-3 font-medium lg:table-cell">Method</th>
                <th scope="col" className="w-[34%] py-3 pr-4 pl-2 text-right font-medium sm:pr-5 lg:w-[33%]">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {payments.map((payment) => (
                <tr key={payment.id} className="hover:bg-zinc-50">
                  <td className="py-3.5 pr-2 pl-4 wrap-anywhere sm:pl-5">
                    <Link href={routes.invoice(payment.invoiceId)} className="rounded-sm font-semibold hover:text-brand-ink hover:underline">
                      {payment.clientName}
                      <span className="sr-only">, {payment.invoiceNumber ?? "draft invoice"}</span>
                    </Link>
                    <p className="mt-0.5 text-xs text-zinc-600">{payment.invoiceNumber ?? "Unnumbered"}</p>
                  </td>
                  <td className="px-2 py-3.5 text-zinc-700">
                    {formatDate(payment.receivedOn)}
                    <p className="mt-0.5 text-xs text-zinc-600 lg:hidden">{payment.method}</p>
                  </td>
                  <td className="hidden px-2 py-3.5 wrap-anywhere lg:table-cell">
                    {payment.method}
                    {payment.reference ? <p className="mt-0.5 text-xs text-zinc-600">{payment.reference}</p> : null}
                  </td>
                  <td className={cn(
                    "py-3.5 pr-4 pl-2 text-right font-medium wrap-anywhere tabular-nums sm:pr-5",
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
          <div className="px-5 py-12 text-center">
            <p className="font-semibold">No payments yet</p>
            <p className="mt-1 text-sm text-zinc-600">Open a posted invoice to record a payment.</p>
            <ButtonLink href={routes.invoices} className="mt-5">View invoices</ButtonLink>
          </div>
        )}
      </section>
    </>
  );
}
