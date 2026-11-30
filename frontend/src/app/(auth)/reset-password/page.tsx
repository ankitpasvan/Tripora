"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { api, unwrap, type ApiResponse } from "@/lib/api";
import { ApiError } from "@/lib/api";
import { useToast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const resetSchema = z
  .object({
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .regex(/[A-Z]/, "Password must contain an uppercase letter.")
      .regex(/[0-9]/, "Password must contain a number."),
    confirmPassword: z.string().min(1, "Please confirm your password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

type ResetForm = z.infer<typeof resetSchema>;

function ResetFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const { toast } = useToast();
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetForm>({ resolver: zodResolver(resetSchema) });

  const onSubmit = async (values: ResetForm) => {
    setServerError("");
    setSubmitting(true);
    try {
      await unwrap<{ message: string }>(
        api.post<ApiResponse<{ message: string }>>("/api/auth/reset-password", {
          token,
          password: values.password,
        }),
      );
      toast("success", "Password reset. Please sign in with your new password.");
      router.push("/login");
    } catch (err) {
      setServerError(
        err instanceof ApiError
          ? err.message
          : "Could not reset your password. The link may have expired.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!token) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Reset link missing</CardTitle>
          <CardDescription>
            This page needs a reset link from your email. Request a new one and
            open the link from your inbox.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/forgot-password">
            <Button className="w-full">Request a new reset link</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-md">
    <Card>
      <CardHeader>
        {/* Step indicator — distinct from the other auth pages */}
        <ol className="mb-4 flex items-center gap-2 text-xs font-medium" aria-label="Reset progress">
          <li className="flex items-center gap-1.5 text-teal-700">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-teal-700 text-[11px] font-bold text-white">✓</span>
            Reset link sent
          </li>
          <li aria-hidden="true" className="h-px w-8 bg-border" />
          <li className="flex items-center gap-1.5 text-ink-900">
            <span className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-teal-700 text-[11px] font-bold text-teal-700">2</span>
            Set new password
          </li>
        </ol>
        <CardTitle>Set a new password</CardTitle>
        <CardDescription>
          Choose a new password for your Tripora account.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div>
            <Label htmlFor="reset-password">New password</Label>
            <Input
              id="reset-password"
              type="password"
              autoComplete="new-password"
              placeholder="At least 8 characters, one uppercase, one number"
              {...register("password")}
            />
            {errors.password && (
              <p role="alert" className="mt-1 text-sm text-red-700">
                {errors.password.message}
              </p>
            )}
          </div>
          <div>
            <Label htmlFor="reset-confirm">Confirm new password</Label>
            <Input
              id="reset-confirm"
              type="password"
              autoComplete="new-password"
              placeholder="Repeat your new password"
              {...register("confirmPassword")}
            />
            {errors.confirmPassword && (
              <p role="alert" className="mt-1 text-sm text-red-700">
                {errors.confirmPassword.message}
              </p>
            )}
          </div>
          {serverError && (
            <p role="alert" className="rounded-md bg-amber-100 px-3 py-2 text-sm text-amber-600">
              {serverError}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? "Resetting…" : "Reset password"}
          </Button>
        </form>
      </CardContent>
    </Card>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetFormInner />
    </Suspense>
  );
}
