"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Link from "next/link";
import { apiPostForm, COMPLAINT_CATEGORIES, type ComplaintCategory } from "../../../components/support/client";
import { Card, Field, PageHeader, Spinner, btnDark, btnOutline, inputCls } from "../../../components/support/ui";

/* LAYOUT: "split dossier" — a dark ink panel on the left (what happens next +
   response promise) and the form on the right. No plain centred form. */

const schema = z.object({
  category: z.enum([
    "TRAIN_BOOKING",
    "FLIGHT_BOOKING",
    "FOOD_ORDER",
    "REFUND",
    "TRAIN_DELAY",
    "CLEANLINESS",
    "STAFF_BEHAVIOUR",
    "OTHER",
  ] as const),
  subject: z.string().min(5, "Give a short subject (at least 5 characters)."),
  description: z.string().min(20, "Please describe the problem in at least 20 characters."),
  bookingRef: z.string().optional(),
  image: z
    .custom<FileList | undefined>()
    .refine((f) => !f || f.length === 0 || f[0].size <= 5 * 1024 * 1024, "Photo must be smaller than 5 MB.")
    .refine(
      (f) => !f || f.length === 0 || f[0].type.startsWith("image/"),
      "Only image files (JPG, PNG) are accepted.",
    )
    .optional(),
});

type FormValues = z.infer<typeof schema>;

export default function ComplaintNewPage() {
  const [submittedNo, setSubmittedNo] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    watch,
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { category: "TRAIN_BOOKING" as ComplaintCategory, subject: "", description: "", bookingRef: "" },
  });
  const imageFiles = watch("image");
  const imageName = imageFiles && imageFiles.length > 0 ? imageFiles[0].name : "";

  async function onSubmit(values: FormValues) {
    setSubmitError("");
    const form = new FormData();
    form.append("category", values.category);
    form.append("subject", values.subject.trim());
    form.append("description", values.description.trim());
    if (values.bookingRef?.trim()) form.append("bookingRef", values.bookingRef.trim());
    if (values.image && values.image.length > 0) form.append("image", values.image[0]);
    try {
      const data = await apiPostForm<{ complaintNo: string }>("/complaints", form);
      setSubmittedNo(data.complaintNo);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : "Could not submit your complaint. Please try again.");
    }
  }

  if (submittedNo) {
    return (
      <main className="mx-auto max-w-3xl bg-[#FAF7F2] px-4 py-8 sm:px-6">
        <Card className="p-6 text-center sm:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-2xl text-emerald-700">✓</div>
          <h1 className="mt-4 text-2xl font-bold text-[#0A1E2E]">Complaint registered</h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
            Your complaint has been filed. Keep this number safe — you can track progress and read admin responses with it.
          </p>
          <div className="mx-auto mt-6 max-w-xs rounded-xl border-2 border-dashed border-[#0E7490]/40 bg-cyan-50/60 px-4 py-5">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">Your complaint number</p>
            <p className="mt-1 break-all text-xl font-bold tracking-tight text-[#0A1E2E]">{submittedNo}</p>
          </div>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href={`/complaints/track?no=${encodeURIComponent(submittedNo)}`} className={btnDark}>
              Track this complaint
            </Link>
            <Link href="/complaints" className={btnOutline}>
              Back to complaints
            </Link>
          </div>
          <p className="mt-4 text-xs text-slate-400">Our support team usually responds within 24 hours.</p>
        </Card>
      </main>
    );
  }

  return (
    <main className="bg-[#FAF7F2] px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <PageHeader
          title="File a complaint"
          subtitle="Tell us what went wrong and we will look into it. Every complaint gets a unique tracking number."
        />
        <div className="grid gap-5 lg:grid-cols-[340px_1fr]">
          {/* ink side panel */}
          <aside className="h-fit rounded-xl bg-[#0A1E2E] p-6 text-white lg:sticky lg:top-4">
            <p className="text-xs font-semibold uppercase tracking-widest text-cyan-300">How it works</p>
            <ol className="mt-4 space-y-4">
              {[
                ["File it", "Describe the problem and attach a photo if you have one."],
                ["We review", "Support reads it and replies on your complaint page, usually within 24 hours."],
                ["You track", "Use your complaint number to follow every update until it is resolved."],
                ["Not happy?", "Escalate from the tracking page and a senior team member takes over."],
              ].map(([title, text], i) => (
                <li key={title} className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0E7490] text-sm font-bold">
                    {i + 1}
                  </span>
                  <div>
                    <p className="text-sm font-bold">{title}</p>
                    <p className="mt-0.5 text-sm leading-relaxed text-slate-300">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="mt-6 rounded-lg border border-white/15 bg-white/5 p-4 text-sm leading-relaxed text-slate-300">
              <span className="font-semibold text-white">Before you file:</span> keep your booking reference or PNR handy —
              it helps us find your trip faster. Photos of tickets, food or seats help even more.
            </div>
          </aside>

          {/* form */}
          <Card className="p-5 sm:p-7">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
              <Field label="What is this about?" error={errors.category?.message}>
                <select {...register("category")} className={inputCls}>
                  {COMPLAINT_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Subject" error={errors.subject?.message}>
                <input className={inputCls} placeholder="e.g. Food order arrived cold and 2 hours late" {...register("subject")} />
              </Field>

              <Field
                label="Describe the problem"
                hint="Include what happened, when, and what you expected. The more specific, the faster we can help."
                error={errors.description?.message}
              >
                <textarea
                  className={`${inputCls} min-h-[140px] resize-y`}
                  placeholder="Tell us what happened…"
                  {...register("description")}
                />
              </Field>

              <Field label="Booking reference / PNR (optional)" hint="Train PNR, flight booking ID or food order number, if you have one." error={errors.bookingRef?.message}>
                <input className={inputCls} placeholder="e.g. 1234567890" {...register("bookingRef")} />
              </Field>

              <Field label="Photo evidence (optional)" hint="JPG or PNG, up to 5 MB. A photo of the ticket, seat or food helps us verify faster." error={errors.image?.message as string | undefined}>
                <input type="file" accept="image/*" {...register("image")} className={inputCls} />
                {imageName ? <p className="mt-1 text-xs text-slate-500">Selected: {imageName}</p> : null}
              </Field>

              {submitError ? (
                <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{submitError}</p>
              ) : null}

              <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-4">
                <button type="submit" disabled={isSubmitting} className={btnDark}>
                  {isSubmitting ? <Spinner /> : null} Submit complaint
                </button>
                <Link href="/complaints" className={btnOutline}>
                  Cancel
                </Link>
              </div>
            </form>
          </Card>
        </div>
      </div>
    </main>
  );
}
