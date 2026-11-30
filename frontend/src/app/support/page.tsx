"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { apiGet, apiPost, type Faq } from "../../components/support/client";
import { Card, EmptyState, Field, SkeletonList, Spinner, btnDark, inputCls } from "../../components/support/ui";
import { FaqAccordion } from "../../components/support/SupportComponents";

/* LAYOUT: "help centre" — ink search hero, a 6-tile topic grid that filters the
   FAQs, accordion below, and a contact card + phone/email strip at the bottom.
   Search-first, unlike any other Worker 9 page. */

const FALLBACK_FAQS: (Faq & { topic: string })[] = [
  {
    topic: "Train booking",
    question: "How do I book a train ticket on Tripora?",
    answer:
      "Search trains between two stations, pick a train and class, check live availability, add passengers and pay. In this demo build, train bookings are clearly labelled DEMO and no real ticket is issued — real booking needs an IRCTC-authorised partner, which we link to from the search page.",
  },
  {
    topic: "Train booking",
    question: "What does AVL, RAC and WL mean?",
    answer:
      "AVL means berths are available, RAC means you get a seat and may share a berth, and WL means you are on the waitlist. Tripora shows a confirmation chance on waitlisted options so you can decide with real information.",
  },
  {
    topic: "Flights",
    question: "Can I book round-trip and multi-city flights?",
    answer:
      "Yes — the flight search supports one-way, round-trip and multi-city trips, with cabin class, fare families and baggage shown before you pay.",
  },
  {
    topic: "Food",
    question: "How does food ordering on a train work?",
    answer:
      "Enter your 10-digit PNR, choose a station on your route, pick a restaurant and dishes, and the food is delivered to your seat at that station. In the demo build no real food is delivered.",
  },
  {
    topic: "Refunds",
    question: "How long does a refund take?",
    answer:
      "Cancelled bookings show their refund status on your dashboard. Refunds typically reach your original payment method in 3–7 business days, depending on your bank.",
  },
  {
    topic: "PNR & tracking",
    question: "How do I check my PNR status or live train status?",
    answer:
      "Use the PNR status tool and live train tracking from the Trains section — enter your PNR or train number and date. Live positions in the demo are simulated and labelled as such.",
  },
  {
    topic: "Account",
    question: "How do I reset my password?",
    answer:
      "Use “Forgot password” on the sign-in page. We email you a reset link that expires after a short time. If you never receive it, check spam or contact support.",
  },
  {
    topic: "Refunds",
    question: "What is the cancellation policy?",
    answer:
      "Each booking shows its own cancellation terms before you pay — free-cancellation windows, charges and the refund amount are shown up front, not hidden in fine print.",
  },
];

const TOPICS = ["All topics", "Train booking", "Flights", "Food", "Refunds", "PNR & tracking", "Account"];

export default function SupportPage() {
  const [faqs, setFaqs] = useState<(Faq & { topic: string })[]>(FALLBACK_FAQS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("All topics");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [contactMsg, setContactMsg] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const data = await apiGet<Faq[] | { faqs: Faq[] }>("/support/faqs");
        const list = Array.isArray(data) ? data : data.faqs || [];
        if (list.length > 0) setFaqs(list.map((f) => ({ ...f, topic: "All topics" })));
      } catch {
        setError("Could not load the latest help articles — showing the built-in guides instead.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return faqs.filter(
      (f) =>
        (topic === "All topics" || f.topic === topic) &&
        (q === "" || f.question.toLowerCase().includes(q) || f.answer.toLowerCase().includes(q)),
    );
  }, [faqs, query, topic]);

  async function sendContact(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !/^\S+@\S+\.\S+$/.test(email) || !message.trim()) {
      setContactMsg("Please fill your name, a valid email and a message.");
      return;
    }
    setSending(true);
    setContactMsg("");
    try {
      await apiPost("/support/contact", { name: name.trim(), email: email.trim(), subject: subject.trim(), message: message.trim() });
      setContactMsg("Thanks — your message was sent. We usually reply within 24 hours.");
      setName("");
      setEmail("");
      setSubject("");
      setMessage("");
    } catch (err) {
      setContactMsg(err instanceof Error ? err.message : "Could not send your message. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="bg-[#FAF7F2] pb-12">
      {/* ink search hero */}
      <section className="bg-[#0A1E2E] px-4 py-10 sm:px-6 sm:py-12">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">How can we help?</h1>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-slate-300">
            Search our guides, or write to us — a real person replies, usually within 24 hours.
          </p>
          <div className="mx-auto mt-6 max-w-xl">
            <input
              className="w-full rounded-full border border-slate-600 bg-white/10 px-5 py-3.5 text-sm text-white outline-none placeholder:text-slate-400 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/30"
              placeholder="Search help — try “refund”, “PNR” or “food”"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-4xl px-4 pt-8 sm:px-6">
        {/* topic tiles */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7">
          {TOPICS.map((t) => (
            <button
              key={t}
              onClick={() => setTopic(t)}
              className={`rounded-xl border px-3 py-3.5 text-sm font-semibold transition ${
                topic === t
                  ? "border-[#0E7490] bg-[#0E7490] text-white"
                  : "border-slate-200 bg-white text-[#0A1E2E] hover:border-[#0E7490]/60"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="mt-8">
          <h2 className="mb-3 text-lg font-bold text-[#0A1E2E]">
            {topic === "All topics" ? "Frequently asked questions" : topic}
          </h2>
          {loading ? (
            <SkeletonList rows={3} />
          ) : filtered.length === 0 ? (
            <EmptyState
              title="No answers match that search"
              description="Try a different word, or write to us below and we will answer directly."
            />
          ) : (
            <FaqAccordion items={filtered} />
          )}
          {error ? <p className="mt-3 text-xs text-slate-400">{error}</p> : null}
        </div>

        {/* contact */}
        <div className="mt-10 grid gap-4 lg:grid-cols-[1fr_300px]">
          <Card className="p-5 sm:p-6">
            <h2 className="text-lg font-bold text-[#0A1E2E]">Write to us</h2>
            <p className="mt-1 text-sm text-slate-600">For anything the guides don&apos;t cover.</p>
            <form onSubmit={sendContact} className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Your name">
                  <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" />
                </Field>
                <Field label="Email">
                  <input className={inputCls} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
                </Field>
              </div>
              <Field label="Subject (optional)">
                <input className={inputCls} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Refund not received" />
              </Field>
              <Field label="Message">
                <textarea className={`${inputCls} min-h-[120px] resize-y`} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Tell us what happened…" />
              </Field>
              {contactMsg ? (
                <p className="rounded-lg border border-cyan-200 bg-cyan-50 px-4 py-3 text-sm text-[#0E7490]">{contactMsg}</p>
              ) : null}
              <button type="submit" disabled={sending} className={btnDark}>
                {sending ? <Spinner /> : null} Send message
              </button>
            </form>
          </Card>
          <div className="space-y-4">
            <Card className="bg-[#0A1E2E] p-5 text-white">
              <h3 className="text-base font-bold">Talk to a person</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Support hours: 8 AM – 10 PM, every day. For urgent train issues on the day of travel, call the railway helpline
                139.
              </p>
              <p className="mt-3 text-sm">
                <span className="text-slate-400">Email: </span>
                <span className="font-semibold">support@tripora.in</span>
              </p>
              <p className="mt-1 text-sm">
                <span className="text-slate-400">Phone: </span>
                <span className="font-semibold">1800-000-0000 (toll-free)</span>
              </p>
            </Card>
            <Card className="p-5">
              <h3 className="text-base font-bold text-[#0A1E2E]">Have a complaint?</h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">
                Complaints get a tracking number and a formal response. Use the complaint flow instead of this form.
              </p>
              <Link href="/complaints/new" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0E7490] hover:underline">
                File a complaint →
              </Link>
            </Card>
          </div>
        </div>
      </div>
    </main>
  );
}
