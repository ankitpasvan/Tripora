"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { BadgeCheck, TrainFront } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { useToast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

type LoginForm = z.infer<typeof loginSchema>;

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();
  const { toast } = useToast();
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values: LoginForm) => {
    setServerError("");
    setSubmitting(true);
    try {
      await login(values.email, values.password);
      toast("success", "Signed in. Welcome back.");
      router.push(searchParams.get("next") || "/dashboard");
      router.refresh();
    } catch (err) {
      setServerError(
        err instanceof ApiError
          ? err.message
          : "Sign-in failed. Please check your details and try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto grid max-w-4xl overflow-hidden rounded-lg border border-border bg-white shadow-card lg:grid-cols-[1fr_1.1fr]">
      {/* Brand panel — left */}
      <div className="hidden flex-col justify-between bg-ink-900 p-8 text-white lg:flex">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-teal-700 text-white">
            <TrainFront className="h-5 w-5" />
          </span>
          <span className="text-xl font-bold tracking-tight">Tripora</span>
        </div>
        <div>
          <h2 className="text-2xl font-bold leading-snug tracking-tight">
            Welcome back.
            <br />
            Your next trip is waiting.
          </h2>
          <ul className="mt-6 space-y-3 text-sm text-white/80">
            {[
              "Your bookings, PNRs and refunds in one place",
              "Live train status and food orders on the same trip",
              "Saved travellers — no retyping passenger details",
            ].map((t) => (
              <li key={t} className="flex items-start gap-2">
                <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-500" />
                {t}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs leading-relaxed text-white/50">
          Demo mode — no real ticket or payment is issued. Train bookings are
          demo until IRCTC partner approval.
        </p>
      </div>

      {/* Form — right */}
      <div className="p-6 sm:p-10">
        <h1 className="text-2xl font-bold tracking-tight text-ink-900">Sign in</h1>
        <p className="mt-1.5 text-sm text-muted">
          One account for trains, flights, food and tracking.
        </p>
        {searchParams.get("expired") === "1" && (
          <p role="alert" className="mt-4 rounded-md bg-amber-100 px-3 py-2 text-sm text-amber-600">
            Your session expired. Please sign in again.
          </p>
        )}
        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
          <div>
            <Label htmlFor="login-email">Email</Label>
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              {...register("email")}
            />
            {errors.email && (
              <p role="alert" className="mt-1 text-sm text-red-700">
                {errors.email.message}
              </p>
            )}
          </div>
          <div>
            <div className="flex items-center justify-between">
              <Label htmlFor="login-password">Password</Label>
              <Link
                href="/forgot-password"
                className="text-sm font-medium text-teal-700 hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <Input
              id="login-password"
              type="password"
              autoComplete="current-password"
              placeholder="Your password"
              {...register("password")}
            />
            {errors.password && (
              <p role="alert" className="mt-1 text-sm text-red-700">
                {errors.password.message}
              </p>
            )}
          </div>
          {serverError && (
            <p role="alert" className="rounded-md bg-amber-100 px-3 py-2 text-sm text-amber-600">
              {serverError}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? "Signing in…" : "Sign in"}
          </Button>
        </form>
        <p className="mt-6 border-t border-border pt-5 text-center text-sm text-muted">
          New to Tripora?{" "}
          <Link href="/register" className="font-medium text-teal-700 hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginFormInner />
    </Suspense>
  );
}
