"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Bell, ShieldCheck, Wallet } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { useToast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";

const registerSchema = z
  .object({
    fullName: z.string().min(2, "Please enter your full name."),
    email: z.string().email("Enter a valid email address."),
    phone: z
      .string()
      .optional()
      .refine((v) => !v || /^[6-9]\d{9}$/.test(v), {
        message: "Enter a valid 10-digit Indian mobile number.",
      }),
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

type RegisterForm = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const { register: registerUser } = useAuth();
  const { toast } = useToast();
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterForm>({ resolver: zodResolver(registerSchema) });

  const onSubmit = async (values: RegisterForm) => {
    setServerError("");
    setSubmitting(true);
    try {
      await registerUser({
        fullName: values.fullName,
        email: values.email,
        password: values.password,
        phone: values.phone || undefined,
      });
      toast("success", "Account created. Welcome to Tripora.");
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors) {
        setServerError(Object.values(err.fieldErrors).join(" ") || err.message);
      } else {
        setServerError(
          err instanceof ApiError ? err.message : "Registration failed. Please try again.",
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      {/* Heading row — outside the card, unlike login */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-ink-900">
            Create your account
          </h1>
          <p className="mt-2 text-base text-muted">
            Free to create. One account for every booking.
          </p>
        </div>
        <p className="text-sm text-muted">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-teal-700 hover:underline">
            Sign in
          </Link>
        </p>
      </div>

      <Card className="mt-6">
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            {/* Two-column field grid */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="register-name">Full name</Label>
                <Input
                  id="register-name"
                  autoComplete="name"
                  placeholder="Your full name"
                  {...register("fullName")}
                />
                {errors.fullName && (
                  <p role="alert" className="mt-1 text-sm text-red-700">
                    {errors.fullName.message}
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="register-phone">Mobile (optional)</Label>
                <Input
                  id="register-phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="10-digit mobile number"
                  {...register("phone")}
                />
                {errors.phone && (
                  <p role="alert" className="mt-1 text-sm text-red-700">
                    {errors.phone.message}
                  </p>
                )}
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="register-email">Email</Label>
                <Input
                  id="register-email"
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
                <Label htmlFor="register-password">Password</Label>
                <Input
                  id="register-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="8+ characters, one uppercase, one number"
                  {...register("password")}
                />
                {errors.password && (
                  <p role="alert" className="mt-1 text-sm text-red-700">
                    {errors.password.message}
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="register-confirm">Confirm password</Label>
                <Input
                  id="register-confirm"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Repeat your password"
                  {...register("confirmPassword")}
                />
                {errors.confirmPassword && (
                  <p role="alert" className="mt-1 text-sm text-red-700">
                    {errors.confirmPassword.message}
                  </p>
                )}
              </div>
            </div>
            {serverError && (
              <p role="alert" className="mt-4 rounded-md bg-amber-100 px-3 py-2 text-sm text-amber-600">
                {serverError}
              </p>
            )}
            <Button type="submit" size="lg" className="mt-6 w-full" disabled={submitting}>
              {submitting ? "Creating account…" : "Create account"}
            </Button>
          </form>

          {/* Benefits strip — inside the card, bottom */}
          <div className="mt-8 grid gap-4 border-t border-border pt-6 sm:grid-cols-3">
            {[
              { icon: ShieldCheck, text: "Secure sign-in with JWT sessions" },
              { icon: Bell, text: "Delay and refund notifications" },
              { icon: Wallet, text: "Saved travellers and trip budget" },
            ].map((b) => (
              <div key={b.text} className="flex items-start gap-2.5 text-sm text-muted">
                <b.icon className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
                {b.text}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
