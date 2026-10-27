"use client";

import { RotateCcw } from "lucide-react";
import { useState, useTransition, type FormEvent } from "react";
import { Alert, Button, Field, Input, Select } from "@/components/ui";
import type { ActionResult } from "@/lib/action-result";
import { formatDate } from "@/lib/dates";
import { centsToInputValue, formatMoney } from "@/lib/money";
import type { InvoicePayment } from "@/server/payments";
import { recordPaymentAction, voidPaymentAction } from "../actions";

type Props = {
  invoiceId: number;
  currency: string;
  totalCents: number;
  paidCents: number;
  balanceCents: number;
  payments: InvoicePayment[];
  methods: readonly string[];
  today: string;
  requestId: string;
  isDraft: boolean;
};

export function PaymentPanel({
  invoiceId, currency, totalCents, paidCents, balanceCents, payments, methods, today, requestId, isDraft,
}: Props) {
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [receivedOn, setReceivedOn] = useState(today);
  const [method, setMethod] = useState(methods[0]);
  const [reference, setReference] = useState("");
  const [confirmation, setConfirmation] = useState<string | null>(null);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();
  const fieldErrors = result?.ok === false ? result.fieldErrors : undefined;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const id = submittedId ?? requestId;
    setSubmittedId(id);
    setResult(null);
    startTransition(async () => {
      try {
        const response = await recordPaymentAction(invoiceId, { id, amount, receivedOn, method, reference });
        setResult(response);
        if (response.ok) {
          setAmount("");
          setReference("");
          setSubmittedId(null);
        }
      } catch {
        setResult({ ok: false, message: "Couldn’t confirm the payment. Retry with the same details." });
      }
    });
  }

  function confirmVoid(paymentId: string) {
    setResult(null);
    startTransition(async () => {
      try {
        const response = await voidPaymentAction(invoiceId, paymentId);
        setResult(response);
        if (response.ok) setConfirmation(null);
      } catch {
        setResult({ ok: false, message: "Couldn’t confirm the change. Try voiding this payment again." });
      }
    });
  }

  return (
    <section aria-labelledby="payments-title" className="mb-8 rounded-xl border border-zinc-200 bg-white">
      <div className="px-5 py-5 sm:px-6">
        <h2 id="payments-title" className="text-lg font-semibold">Payments</h2>
      </div>
      {isDraft ? null : (
        <dl className="grid grid-cols-3 gap-3 border-y border-zinc-200 bg-brand-soft px-4 py-4 sm:px-6">
          {([
            ["Invoice total", totalCents],
            ["Received", paidCents],
            ["Balance due", balanceCents],
          ] as const).map(([label, cents]) => (
            <div key={label} className="min-w-0">
              <dt className="text-xs font-medium text-brand-ink sm:text-sm">{label}</dt>
              <dd className="mt-1 text-base font-semibold wrap-anywhere tabular-nums sm:text-xl">
                {formatMoney(cents, currency)}
              </dd>
            </div>
          ))}
        </dl>
      )}

      <div className="grid gap-6 p-5 sm:p-6 xl:grid-cols-2 xl:gap-9">
        {result?.message ? (
          <Alert tone={result.ok ? "success" : "error"} className="xl:col-span-2">{result.message}</Alert>
        ) : null}
        {isDraft ? null : (
          <div className="min-w-0">
            <h3 className="mb-3 text-sm font-semibold">Record a payment</h3>
            {balanceCents > 0 ? (
              <form onSubmit={submit} className="space-y-4">
                <fieldset disabled={pending || confirmation !== null} className="grid min-w-0 grid-cols-2 gap-3">
                  <Field label={`Amount (${currency})`} htmlFor="payment-amount" error={fieldErrors?.amount}>
                    <Input
                      id="payment-amount" value={amount} onChange={(event) => setAmount(event.target.value)}
                      inputMode="decimal" placeholder="0.00" required maxLength={24}
                      aria-invalid={!!fieldErrors?.amount}
                      aria-describedby={fieldErrors?.amount ? "payment-amount-description" : undefined}
                    />
                    <button
                      type="button" className="mt-1 rounded-sm text-xs font-medium text-brand-ink hover:underline disabled:opacity-50"
                      onClick={() => setAmount(centsToInputValue(balanceCents))}
                    >
                      Use full balance
                    </button>
                  </Field>
                  <Field label="Date received" htmlFor="payment-date" error={fieldErrors?.receivedOn}>
                    <Input
                      id="payment-date" type="date" value={receivedOn} max={today} required
                      onChange={(event) => setReceivedOn(event.target.value)}
                      aria-invalid={!!fieldErrors?.receivedOn}
                      aria-describedby={fieldErrors?.receivedOn ? "payment-date-description" : undefined}
                    />
                  </Field>
                  <Field label="Method" htmlFor="payment-method">
                    <Select id="payment-method" value={method} onChange={(event) => setMethod(event.target.value)}>
                      {methods.map((value) => <option key={value}>{value}</option>)}
                    </Select>
                  </Field>
                  <Field label="Reference (optional)" htmlFor="payment-reference" error={fieldErrors?.reference}>
                    <Input
                      id="payment-reference" value={reference} onChange={(event) => setReference(event.target.value)}
                      maxLength={160} placeholder="e.g. Transfer ID"
                      aria-invalid={!!fieldErrors?.reference}
                      aria-describedby={fieldErrors?.reference ? "payment-reference-description" : undefined}
                    />
                  </Field>
                </fieldset>
                <Button type="submit" disabled={pending || confirmation !== null}>
                  {pending && !confirmation ? "Recording…" : "Record payment"}
                </Button>
              </form>
            ) : <p className="text-sm text-zinc-600">This invoice has no remaining balance.</p>}
          </div>
        )}

        <div className="min-w-0">
          <h3 className="mb-3 text-sm font-semibold">Payment history</h3>
          {payments.length ? (
            <ul className="divide-y divide-zinc-100 border-y border-zinc-100">
              {payments.map((payment) => (
                <li key={payment.id} className="py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium tabular-nums">
                        {formatMoney(payment.amountCents, payment.currency)}
                        {payment.voidedAt ? <span className="ml-2 text-xs font-medium text-zinc-600">Voided</span> : null}
                      </p>
                      <p className="mt-1 text-xs text-zinc-600">
                        {formatDate(payment.receivedOn)} · {payment.method}
                      </p>
                      {payment.reference ? <p className="mt-1 text-xs wrap-anywhere text-zinc-600">{payment.reference}</p> : null}
                    </div>
                    {payment.voidedAt || confirmation === payment.id ? null : (
                      <Button
                        size="sm" variant="ghost" disabled={pending || confirmation !== null}
                        aria-label={`Void payment of ${formatMoney(payment.amountCents, payment.currency)} received ${formatDate(payment.receivedOn)}`}
                        onClick={() => { setResult(null); setConfirmation(payment.id); }}
                      >
                        <RotateCcw size={14} aria-hidden /> Void
                      </Button>
                    )}
                  </div>
                  {confirmation === payment.id ? (
                    <div role="group" aria-label="Confirm void" className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-zinc-50 p-2.5">
                      <p className="basis-full text-sm text-zinc-700">Void this entry and restore its amount to the balance?</p>
                      <Button size="sm" variant="danger" disabled={pending} onClick={() => confirmVoid(payment.id)}>
                        {pending ? "Voiding…" : "Void payment"}
                      </Button>
                      <Button size="sm" variant="ghost" disabled={pending} onClick={() => setConfirmation(null)}>Cancel</Button>
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-zinc-600">No payments recorded yet.</p>}
        </div>
      </div>
    </section>
  );
}
