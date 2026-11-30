"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  apiDelete,
  apiGet,
  apiPost,
  apiPut,
  getErrorMessage,
  normalizeTraveller,
  type Traveller,
} from "../../components/trains/api";
import {
  Card,
  EmptyState,
  ErrorState,
  PrimaryButton,
  SecondaryButton,
  Skeleton,
  Spinner,
} from "../../components/trains/ui";

/**
 * LAYOUT — "People directory": a grid of person cards on the left and
 * one sticky add/edit form panel on the right. No other Tripora page
 * uses a directory grid + sticky form.
 */
const travellerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  age: z
    .number({ invalid_type_error: "Age is required" })
    .min(1, "Age must be at least 1")
    .max(100, "Age must be at most 100"),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]),
  berthPreference: z.string().optional(),
  foodPreference: z.string().optional(),
  relation: z.string().optional(),
});

type TravellerFormValues = z.infer<typeof travellerSchema>;

function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

export default function TravellersPage() {
  const [travellers, setTravellers] = useState<Traveller[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [formMessage, setFormMessage] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const form = useForm<TravellerFormValues>({
    resolver: zodResolver(travellerSchema),
    defaultValues: {
      name: "",
      age: 30,
      gender: "MALE",
      berthPreference: "NO_PREFERENCE",
      foodPreference: "VEG",
      relation: "",
    },
  });

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const raw = await apiGet<unknown[]>("/api/passengers");
      setTravellers(
        (Array.isArray(raw) ? raw : []).map((r) =>
          normalizeTraveller(r as Record<string, unknown>),
        ),
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const startEdit = (t: Traveller) => {
    setEditingId(t.id);
    setFormError("");
    setFormMessage("");
    form.reset({
      name: t.name,
      age: t.age,
      gender: t.gender,
      berthPreference: t.berthPreference ?? "NO_PREFERENCE",
      foodPreference: t.foodPreference ?? "VEG",
      relation: t.relation ?? "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const startAdd = () => {
    setEditingId(null);
    setFormError("");
    setFormMessage("");
    form.reset({
      name: "",
      age: 30,
      gender: "MALE",
      berthPreference: "NO_PREFERENCE",
      foodPreference: "VEG",
      relation: "",
    });
  };

  const onSubmit = async (values: TravellerFormValues) => {
    setFormError("");
    setFormMessage("");
    setSaving(true);
    try {
      if (editingId) {
        const raw = await apiPut<Record<string, unknown>>(
          `/api/passengers/${encodeURIComponent(editingId)}`,
          values,
        );
        const updated = normalizeTraveller(raw);
        setTravellers((list) =>
          list.map((t) => (t.id === editingId ? updated : t)),
        );
        setFormMessage("Traveller updated.");
      } else {
        const raw = await apiPost<Record<string, unknown>>(
          "/api/passengers",
          values,
        );
        setTravellers((list) => [...list, normalizeTraveller(raw)]);
        setFormMessage("Traveller saved. You can pick them in one tap while booking.");
        form.reset({
          name: "",
          age: 30,
          gender: "MALE",
          berthPreference: "NO_PREFERENCE",
          foodPreference: "VEG",
          relation: "",
        });
      }
      setEditingId(null);
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const doDelete = async (id: string) => {
    setDeleting(true);
    try {
      await apiDelete(`/api/passengers/${encodeURIComponent(id)}`);
      setTravellers((list) => list.filter((t) => t.id !== id));
      setConfirmDeleteId(null);
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#FAF7F2] px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#0E7490]">
              Saved travellers
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0A1E2E] sm:text-3xl">
              Your people, ready to book
            </h1>
            <p className="mt-1 max-w-xl text-sm text-slate-500">
              Save family and friends once, then add them to any train booking
              in one tap — no retyping names and ages every time.
            </p>
          </div>
          <Link href="/dashboard">
            <SecondaryButton>← Back to dashboard</SecondaryButton>
          </Link>
        </div>

        {loading ? (
          <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_360px]">
            <div className="grid gap-4 sm:grid-cols-2">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-36 w-full" />
              ))}
            </div>
            <Skeleton className="h-96 w-full" />
          </div>
        ) : error ? (
          <div className="mt-6">
            <ErrorState message={error} onRetry={load} />
          </div>
        ) : (
          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
            {/* Directory grid */}
            <div>
              {travellers.length === 0 ? (
                <EmptyState
                  title="No saved travellers yet"
                  message="Add your first traveller with the form on the right — yourself, family, or anyone you book for regularly."
                />
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {travellers.map((t) => (
                    <Card
                      key={t.id}
                      className={`p-5 ${
                        editingId === t.id ? "ring-2 ring-[#0E7490]" : ""
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#0E7490] text-base font-bold text-white">
                          {initials(t.name)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-base font-bold text-[#0A1E2E]">
                            {t.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {t.age} yrs ·{" "}
                            {t.gender === "MALE"
                              ? "Male"
                              : t.gender === "FEMALE"
                                ? "Female"
                                : "Other"}
                            {t.relation ? ` · ${t.relation}` : ""}
                          </p>
                        </div>
                      </div>
                      <dl className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-sm">
                        <div className="flex justify-between">
                          <dt className="text-slate-500">Berth</dt>
                          <dd className="font-medium text-[#0A1E2E]">
                            {t.berthPreference && t.berthPreference !== "NO_PREFERENCE"
                              ? t.berthPreference
                              : "No preference"}
                          </dd>
                        </div>
                        <div className="flex justify-between">
                          <dt className="text-slate-500">Food</dt>
                          <dd className="font-medium text-[#0A1E2E]">
                            {t.foodPreference ?? "Veg"}
                          </dd>
                        </div>
                      </dl>
                      <div className="mt-4 flex gap-2">
                        <button
                          onClick={() => startEdit(t)}
                          className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-[#0A1E2E] hover:bg-slate-50"
                        >
                          Edit
                        </button>
                        {confirmDeleteId === t.id ? (
                          <button
                            onClick={() => doDelete(t.id)}
                            disabled={deleting}
                            className="flex-1 rounded-lg bg-red-700 px-3 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-50"
                          >
                            {deleting ? "Deleting…" : "Confirm delete"}
                          </button>
                        ) : (
                          <button
                            onClick={() => setConfirmDeleteId(t.id)}
                            className="flex-1 rounded-lg border border-red-300 bg-white px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                      {confirmDeleteId === t.id ? (
                        <button
                          onClick={() => setConfirmDeleteId(null)}
                          className="mt-2 w-full text-xs font-medium text-slate-500 hover:underline"
                        >
                          Cancel
                        </button>
                      ) : null}
                    </Card>
                  ))}
                </div>
              )}
            </div>

            {/* Sticky form panel */}
            <aside>
              <div className="sticky top-6">
                <Card className="p-5 sm:p-6">
                  <h2 className="text-base font-bold text-[#0A1E2E]">
                    {editingId ? "Edit traveller" : "Add a traveller"}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Details are used to pre-fill passenger forms at booking.
                  </p>
                  <form
                    onSubmit={form.handleSubmit(onSubmit)}
                    className="mt-5 space-y-4"
                  >
                    <div>
                      <label className="mb-1 block text-sm font-medium text-[#0A1E2E]">
                        Full name
                      </label>
                      <input
                        {...form.register("name")}
                        placeholder="As on ID proof"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#0E7490] focus:ring-2 focus:ring-[#0E7490]/20"
                      />
                      {form.formState.errors.name ? (
                        <p className="mt-1 text-xs text-red-600">
                          {form.formState.errors.name.message}
                        </p>
                      ) : null}
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1 block text-sm font-medium text-[#0A1E2E]">
                          Age
                        </label>
                        <input
                          type="number"
                          {...form.register("age", { valueAsNumber: true })}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#0E7490] focus:ring-2 focus:ring-[#0E7490]/20"
                        />
                        {form.formState.errors.age ? (
                          <p className="mt-1 text-xs text-red-600">
                            {form.formState.errors.age.message}
                          </p>
                        ) : null}
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-[#0A1E2E]">
                          Gender
                        </label>
                        <select
                          {...form.register("gender")}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#0E7490]"
                        >
                          <option value="MALE">Male</option>
                          <option value="FEMALE">Female</option>
                          <option value="OTHER">Other</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-[#0A1E2E]">
                        Relation (optional)
                      </label>
                      <input
                        {...form.register("relation")}
                        placeholder="Self, Spouse, Child, Parent…"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#0E7490] focus:ring-2 focus:ring-[#0E7490]/20"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1 block text-sm font-medium text-[#0A1E2E]">
                          Berth
                        </label>
                        <select
                          {...form.register("berthPreference")}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#0E7490]"
                        >
                          <option value="NO_PREFERENCE">No preference</option>
                          <option value="LOWER">Lower</option>
                          <option value="MIDDLE">Middle</option>
                          <option value="UPPER">Upper</option>
                          <option value="SIDE_LOWER">Side lower</option>
                          <option value="SIDE_UPPER">Side upper</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-[#0A1E2E]">
                          Food
                        </label>
                        <select
                          {...form.register("foodPreference")}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#0E7490]"
                        >
                          <option value="VEG">Veg</option>
                          <option value="NON_VEG">Non-veg</option>
                          <option value="JAIN">Jain</option>
                          <option value="NO_FOOD">No food</option>
                        </select>
                      </div>
                    </div>
                    {formError ? (
                      <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                        {formError}
                      </p>
                    ) : null}
                    {formMessage ? (
                      <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                        {formMessage}
                      </p>
                    ) : null}
                    <div className="flex gap-2">
                      <PrimaryButton
                        type="submit"
                        disabled={saving}
                        className="flex-1"
                      >
                        {saving
                          ? "Saving…"
                          : editingId
                            ? "Save changes"
                            : "Add traveller"}
                      </PrimaryButton>
                      {editingId ? (
                        <SecondaryButton type="button" onClick={startAdd}>
                          Cancel
                        </SecondaryButton>
                      ) : null}
                    </div>
                  </form>
                </Card>
                {saving ? <Spinner label="Saving traveller…" /> : null}
              </div>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
