"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Clock3, FilePenLine, Files, Settings2, Wallet } from "lucide-react";
import { cn } from "@/components/ui";
import { routes } from "@/lib/routes";

const links = [
  { key: "invoices", href: routes.invoices, label: "Invoices", Icon: Files },
  { key: "payments", href: routes.payments, label: "Payments", Icon: Wallet },
  { key: "overdue", href: `${routes.invoices}?status=overdue`, label: "Overdue", Icon: Clock3 },
  { key: "draft", href: `${routes.invoices}?status=draft`, label: "Drafts", Icon: FilePenLine },
  { key: "settings", href: routes.settings, label: "Settings", Icon: Settings2 },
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
    <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-0.5 md:flex-col md:items-stretch md:gap-1">
      {links.map((link) => {
        const active = link.key === activeKey;
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-10 items-center gap-2.5 rounded-lg px-2 text-sm font-medium transition-colors md:px-3",
              active ? "bg-brand-soft text-brand-ink" : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900",
            )}
          >
            <link.Icon size={17} strokeWidth={1.8} aria-hidden className="hidden md:block" />
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
