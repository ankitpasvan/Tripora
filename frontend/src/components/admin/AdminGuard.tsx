"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { TOKEN_KEY } from "@/lib/api";
import { fetchMe } from "./api";
import { Skeleton } from "./ui";

/**
 * Admin route guard.
 * - No token  -> /login?error=admin_required
 * - /api/auth/me role is not ADMIN -> /login?error=forbidden
 * Nothing under /admin renders until the role is verified against the API.
 */
export default function AdminGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [state, setState] = useState<"checking" | "allowed">("checking");

  useEffect(() => {
    let cancelled = false;
    async function check() {
      const token =
        typeof window !== "undefined" ? window.localStorage.getItem(TOKEN_KEY) : null;
      if (!token) {
        router.replace("/login?error=admin_required");
        return;
      }
      try {
        const me = await fetchMe();
        const role = (me.role || "").toString().toUpperCase();
        if (role !== "ADMIN") {
          router.replace("/login?error=forbidden");
          return;
        }
        if (!cancelled) setState("allowed");
      } catch {
        // 401s are also redirected by the api interceptor; any other failure
        // is treated as "not verified" — never show admin data unverified.
        if (!cancelled) router.replace("/login?error=admin_required");
      }
    }
    void check();
    return () => {
      cancelled = true;
    };
  }, [router]);

  if (state !== "allowed") {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <Skeleton className="h-8 w-56" />
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
        <Skeleton className="mt-6 h-64 w-full" />
        <p className="mt-4 text-center text-sm text-muted">Verifying admin access…</p>
      </div>
    );
  }

  return <>{children}</>;
}
