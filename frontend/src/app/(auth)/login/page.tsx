"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { BadgeCheck, Eye, EyeOff, Lock, LogIn, Mail, TrainFront } from "lucide-react";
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

const TRAIN_PHOTO_URL =
  "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a6/Bengaluru_-_Ernakulam_Vande_Bharat_Express.jpg/1920px-Bengaluru_-_Ernakulam_Vande_Bharat_Express.jpg";

const DEMO_EMAIL = "demo@tripora.in";
const DEMO_PASSWORD = "Demo@1234";

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();
  const { toast } = useToast();
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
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

  const fillDemo = () => {
    setValue("email", DEMO_EMAIL);
    setValue("password", DEMO_PASSWORD);
    setServerError("");
  };

  return (
    <div className="mx-auto grid max-w-5xl overflow-hidden rounded-lg border border-border bg-white shadow-card lg:grid-cols-[1.05fr_1fr]">
      {/* Form — left, compact IRCTC-style card */}
      <div className="p-6 sm:p-10">
        <div className="flex items-center gap-2 lg:hidden">
          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-teal-700 text-white">
            <TrainFront className="h-5 w-5" />
          </span>
          <span className="text-xl font-bold tracking-tight text-ink-900">Tripora</span>
        </div>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink-900 lg:mt-0">
          Sign in to Tripora
        </h1>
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
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                className="pl-9"
                {...register("email")}
              />
            </div>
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
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <Input
                id="login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Your password"
                className="pl-9 pr-10"
                {...register("password")}
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted hover:text-ink-900"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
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
          <Button type="submit" size="lg" className="w-full" disabled={submitting}>
            <LogIn className="h-4 w-4" />
            {submitting ? "Signing in…" : "LOGIN"}
          </Button>
        </form>

        {/* Demo login — visible, clearly labelled */}
        <div className="mt-6 rounded-md border border-amber-600/30 bg-amber-100/60 p-4">
          <p className="text-sm font-semibold text-ink-900">Try the demo account</p>
          <p className="mt-1 font-mono text-sm text-muted">
            {DEMO_EMAIL} · {DEMO_PASSWORD}
          </p>
          <Button type="button" variant="secondary" size="sm" className="mt-3" onClick={fillDemo}>
            Fill demo login
          </Button>
        </div>

        <p className="mt-6 border-t border-border pt-5 text-center text-sm text-muted">
          New to Tripora?{" "}
          <Link href="/register" className="font-medium text-teal-700 hover:underline">
            Create an account
          </Link>
        </p>
        <p className="mt-3 text-center text-xs text-muted">
          Demo mode — no real ticket or payment is issued.
        </p>
      </div>

      {/* Visual panel — right: train photo + what signing in unlocks */}
      <div className="relative hidden min-h-[540px] lg:block">
        <img
          src={TRAIN_PHOTO_URL}
          alt="Vande Bharat Express at a station platform"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-ink-900/55" aria-hidden="true" />
        <div className="relative flex h-full flex-col justify-between p-8 text-white">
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
            <p className="mt-3 text-sm font-medium text-white/75">
              After you sign in, you get:
            </p>
            <ul className="mt-4 space-y-3 text-sm text-white/85">
              {[
                "My Trips — bookings, PNRs and refunds in one place",
                "Live train tracking and food ordering on the same trip",
                "Saved travellers — no retyping passenger details",
              ].map((t) => (
                <li key={t} className="flex items-start gap-2">
                  <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-500" />
                  {t}
                </li>
              ))}
            </ul>
            <p className="mt-6 text-xs leading-relaxed text-white/50">
              Photo: Vande Bharat Express · Wikimedia Commons
            </p>
          </div>
        </div>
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
