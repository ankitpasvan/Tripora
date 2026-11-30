"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { TOKEN_KEY } from "@/lib/api";
import { cn } from "@/lib/utils";
import { fetchMe } from "./api";

const NAV = [
  { href: "/admin", label: "Overview", exact: true },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/bookings", label: "Bookings" },
  { href: "/admin/food", label: "Food Orders" },
  { href: "/admin/complaints", label: "Complaints" },
  { href: "/admin/refunds", label: "Refunds" },
  { href: "/admin/payments", label: "Payments" },
  { href: "/admin/reports", label: "Reports" },
  { href: "/admin/audit-logs", label: "Audit Logs" },
  { href: "/admin/settings", label: "Settings" },
];

export default function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [email, setEmail] = useState<string>("");

  useEffect(() => {
    fetchMe()
      .then((me) => setEmail(me.email || ""))
      .catch(() => setEmail(""));
  }, []);

  function logout() {
    window.localStorage.removeItem(TOKEN_KEY);
    router.push("/login");
  }

  return (
    <div className="min-h-screen bg-paper">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-border bg-ink text-white lg:flex">
        <div className="px-5 pb-4 pt-6">
          <Link href="/admin" className="text-xl font-bold tracking-tight">
            Tripora <span className="text-teal-500">Admin</span>
          </Link>
          <p className="mt-1 text-xs text-white/60">Operations console</p>
          <span className="mt-3 inline-flex items-center rounded-full bg-amber px-2.5 py-0.5 text-[11px] font-bold text-ink">
            DEMO DATA — not real bookings
          </span>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2" aria-label="Admin">
          {NAV.map((item) => {
            const active = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "block rounded-md px-3 py-2 text-sm font-medium",
                  active ? "bg-white/10 text-white" : "text-white/70 hover:bg-white/5 hover:text-white",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-white/10 px-5 py-4">
          <p className="truncate text-xs text-white/60">{email || "Admin"}</p>
          <div className="mt-3 flex gap-2">
            <Link
              href="/"
              className="rounded-md border border-white/20 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10"
            >
              View site
            </Link>
            <button
              type="button"
              onClick={logout}
              className="rounded-md border border-white/20 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10"
            >
              Log out
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="border-b border-border bg-ink text-white lg:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <Link href="/admin" className="text-lg font-bold tracking-tight">
            Tripora <span className="text-teal-500">Admin</span>
          </Link>
          <button
            type="button"
            onClick={logout}
            className="rounded-md border border-white/20 px-3 py-1.5 text-xs font-semibold"
          >
            Log out
          </button>
        </div>
        <nav
          className="flex gap-1 overflow-x-auto px-3 pb-3"
          aria-label="Admin"
        >
          {NAV.map((item) => {
            const active = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold",
                  active ? "bg-white text-ink" : "bg-white/10 text-white/80",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>

      <main className="lg:pl-64">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">{children}</div>
      </main>
    </div>
  );
}
