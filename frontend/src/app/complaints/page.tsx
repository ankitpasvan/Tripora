import Link from "next/link";
import { Card, PageHeader } from "../../components/support/ui";

/* LAYOUT: "hub" — short intro, then two large contrasting option cards
   (ink for file-new, white for track-existing) side by side, with a strip of
   what-happens-next underneath. Distinct from every other Worker 9 page. */

export default function ComplaintsPage() {
  return (
    <main className="mx-auto max-w-5xl bg-[#FAF7F2] px-4 py-8 sm:px-6">
      <PageHeader
        title="Complaints & support"
        subtitle="Something went wrong with a train, flight or food order? Tell us — every complaint gets a unique number you can track until it is resolved."
      />

      <div className="grid gap-4 md:grid-cols-2">
        <Link
          href="/complaints/new"
          className="group rounded-xl bg-[#0A1E2E] p-6 text-white transition hover:bg-[#14334a] sm:p-8"
        >
          <p className="text-xs font-semibold uppercase tracking-widest text-cyan-300">Start here</p>
          <h2 className="mt-2 text-xl font-bold sm:text-2xl">File a new complaint</h2>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-300">
            Train or flight booking, food order, refund, delay, cleanliness — describe it, attach a photo if you have one, and
            get your complaint number instantly.
          </p>
          <span className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#0E7490] px-4 py-2.5 text-sm font-semibold text-white">
            File a complaint <span aria-hidden>→</span>
          </span>
        </Link>

        <Link
          href="/complaints/track"
          className="group rounded-xl border border-slate-200 bg-white p-6 transition hover:border-[#0E7490]/60 sm:p-8"
        >
          <p className="text-xs font-semibold uppercase tracking-widest text-[#0E7490]">Already filed?</p>
          <h2 className="mt-2 text-xl font-bold text-[#0A1E2E] sm:text-2xl">Track your complaint</h2>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-600">
            Enter your complaint number to see its status, read the admin&apos;s responses, and escalate it if nothing has
            happened.
          </p>
          <span className="mt-5 inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-[#0A1E2E] group-hover:border-[#0E7490] group-hover:text-[#0E7490]">
            Track a complaint <span aria-hidden>→</span>
          </span>
        </Link>
      </div>

      <Card className="mt-6 p-5 sm:p-6">
        <h3 className="text-base font-bold text-[#0A1E2E]">What happens after you file</h3>
        <ol className="mt-4 grid gap-4 sm:grid-cols-3">
          {[
            ["1 · Acknowledged", "You get a unique complaint number immediately. Keep it safe — it is your reference."],
            ["2 · Reviewed", "Our support team reviews it and replies on the same complaint page, usually within 24 hours."],
            ["3 · Resolved", "You can track every step. If the response is not satisfactory, escalate it from the tracking page."],
          ].map(([title, text]) => (
            <li key={title} className="rounded-lg bg-[#FAF7F2] p-4">
              <p className="text-sm font-bold text-[#0A1E2E]">{title}</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">{text}</p>
            </li>
          ))}
        </ol>
      </Card>

      <p className="mt-6 text-center text-sm text-slate-500">
        Need general help instead? Visit the{" "}
        <Link href="/support" className="font-semibold text-[#0E7490] hover:underline">
          Help centre
        </Link>
        .
      </p>
    </main>
  );
}
