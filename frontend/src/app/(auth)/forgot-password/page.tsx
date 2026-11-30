"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Mail } from "lucide-react";
import { api, unwrap, type ApiResponse } from "@/lib/api";
import { ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";

const forgotSchema = z.object({
  email: z.string().email("Enter a valid email address."),
});

type ForgotForm = z.infer<typeof forgotSchema>;

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotForm>({ resolver: zodResolver(forgotSchema) });

  const onSubmit = async (values: ForgotForm) => {
    setServerError("");
    setSubmitting(true);
    try {
      await unwrap<{ message: string }>(
        api.post<ApiResponse<{ message: string }>>(
          "/api/auth/forgot-password",
          { email: values.email },
        ),
      );
      setSent(true);
    } catch (err) {
      setServerError(
        err instanceof ApiError
          ? err.message
          : "Could not send the reset link. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md">
      {/* Centred icon-led composition — distinct from login/register */}
      <div className="mb-6 flex flex-col items-center text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-teal-50">
          <Mail className="h-6 w-6 text-teal-700" />
        </span>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-ink-900">
          Forgot your password?
        </h1>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
          Enter the email you signed up with and we will send a password reset
          link. The link expires in 1 hour.
        </p>
      </div>
      <Card>
      <CardContent className="pt-6">
        {sent ? (
          <div>
            <p role="status" className="rounded-md bg-teal-50 px-3 py-3 text-sm text-teal-700">
              If an account exists for that email, a reset link has been sent.
              Check your inbox (and spam folder). The link expires in 1 hour.
            </p>
            <p className="mt-5 text-center text-sm text-muted">
              <Link href="/login" className="font-medium text-teal-700 hover:underline">
                Back to sign in
              </Link>
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div>
              <Label htmlFor="forgot-email">Email</Label>
              <Input
                id="forgot-email"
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
            {serverError && (
              <p role="alert" className="rounded-md bg-amber-100 px-3 py-2 text-sm text-amber-600">
                {serverError}
              </p>
            )}
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? "Sending…" : "Send reset link"}
            </Button>
            <p className="text-center text-sm text-muted">
              <Link href="/login" className="font-medium text-teal-700 hover:underline">
                Back to sign in
              </Link>
            </p>
          </form>
        )}
      </CardContent>
      </Card>
    </div>
  );
}
