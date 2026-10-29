"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "@/components/ui";
import { routes } from "@/lib/routes";

const links = [
  { key: "invoices", href: routes.invoices, label: "Invoices" },
  { key: "payments", href: routes.payments, label: "Payments" },
  { key: "overdue", href: `${routes.invoices}?status=overdue`, label: "Overdue" },
  { key: "draft", href: `${routes.invoices}?status=draft`, label: "Drafts" },
  { key: "settings", href: routes.settings, label: "Settings" },
];

export function MainNav() {
  const pathname = usePathname();
  const status = useSearchParams().get("status");
  if (pathname === routes.invoices && (status === "overdue" || status === "draft")) {
    return <MainNavLinks activeKey={status} />;
  }
  const current = links.find(({ href }) => href === pathname || pathname.startsWith(`${href}/`));
  return <MainNavLinks activeKey={current?.key} />;
}

export function MainNavLinks({ activeKey }: { activeKey?: string }) {
  return (
    <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-x-3 md:flex-col md:items-stretch md:gap-1">
      {links.map((link) => {
        const active = link.key === activeKey;
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "-mb-px flex min-h-11 items-center border-b-2 text-sm transition-colors md:mb-0 md:min-h-9 md:border-b-0 md:px-2",
              active
                ? "border-brand font-semibold text-brand-ink md:bg-zinc-100"
                : "border-transparent text-zinc-600 hover:text-zinc-900 md:hover:bg-zinc-100",
              link.key === "settings" && "md:mt-3",
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
