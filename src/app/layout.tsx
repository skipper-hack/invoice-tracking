import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { Suspense } from "react";
import { MainNav, MainNavLinks } from "@/components/main-nav";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Simple Invoice", template: "%s · Simple Invoice" },
  description: "Create freelance invoices, record payments and track outstanding balances.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${GeistSans.variable} h-full antialiased`}>
      <body className="min-h-full bg-zinc-50 font-sans text-zinc-900">
        <a href="#main" className="sr-only z-50 focus:not-sr-only focus:absolute focus:bg-white focus:p-3">
          Skip to content
        </a>
        <div className="min-h-screen md:grid md:grid-cols-[210px_minmax(0,1fr)] lg:grid-cols-[230px_minmax(0,1fr)]">
          <header className="flex flex-col gap-2 border-b border-zinc-200 bg-white px-4 pt-3 pb-2 md:sticky md:top-0 md:h-screen md:gap-8 md:border-r md:border-b-0 md:px-4 md:py-7 lg:px-5">
            <p className="px-1 text-lg font-semibold tracking-tight md:px-3">Simple Invoice</p>
            <Suspense fallback={<MainNavLinks />}>
              <MainNav />
            </Suspense>
          </header>
          <main id="main" className="mx-auto w-full min-w-0 max-w-[1330px] px-4 pt-7 pb-10 sm:px-7 md:pt-10 lg:px-11 lg:pt-12">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
