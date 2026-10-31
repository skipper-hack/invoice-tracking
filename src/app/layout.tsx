import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { Suspense } from "react";
import { MainNav, MainNavLinks } from "@/components/main-nav";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "invoice-tracking", template: "%s · invoice-tracking" },
  description: "Create freelance invoices, record payments and track outstanding balances.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${GeistSans.variable} h-full antialiased`}>
      <body className="min-h-full bg-white font-sans text-zinc-900">
        <a href="#main" className="sr-only z-50 focus:not-sr-only focus:absolute focus:bg-white focus:p-3">
          Skip to content
        </a>
        <div className="min-h-screen md:grid md:grid-cols-[184px_minmax(0,1fr)] lg:grid-cols-[208px_minmax(0,1fr)]">
          <header className="flex flex-col gap-1 border-b border-zinc-200 bg-zinc-50 px-4 pt-3 md:sticky md:top-0 md:h-screen md:gap-7 md:border-r md:border-b-0 md:px-4 md:py-7 lg:px-5">
            <p className="text-base font-semibold tracking-tight md:px-2">invoice-tracking</p>
            <Suspense fallback={<MainNavLinks />}>
              <MainNav />
            </Suspense>
          </header>
          <main id="main" className="mx-auto w-full min-w-0 max-w-[1240px] px-4 pt-6 pb-10 sm:px-7 md:pt-9 lg:px-11 lg:pt-10">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
