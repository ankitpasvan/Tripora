import Link from "next/link";
import { TrainFront } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-border bg-ink-900 text-white">
      <div className="container grid gap-10 py-12 md:grid-cols-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-teal-700 text-white">
              <TrainFront className="h-5 w-5" />
            </span>
            <span className="text-xl font-bold tracking-tight">Tripora</span>
          </div>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/70">
            One trip. Every booking. Trains, flights, food on train and live
            journey tracking in a single place.
          </p>
        </div>

        <nav aria-label="Book">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-white/50">
            Book
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link href="/trains/search" className="text-white/80 hover:text-white">
                Train tickets
              </Link>
            </li>
            <li>
              <Link href="/flights/search" className="text-white/80 hover:text-white">
                Flight tickets
              </Link>
            </li>
            <li>
              <Link href="/food" className="text-white/80 hover:text-white">
                Food on train
              </Link>
            </li>
            <li>
              <Link href="/tracking" className="text-white/80 hover:text-white">
                Live train tracking
              </Link>
            </li>
          </ul>
        </nav>

        <nav aria-label="Your trips">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-white/50">
            Your trips
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link href="/dashboard" className="text-white/80 hover:text-white">
                My trips
              </Link>
            </li>
            <li>
              <Link href="/support" className="text-white/80 hover:text-white">
                Complaints &amp; support
              </Link>
            </li>
            <li>
              <Link href="/profile" className="text-white/80 hover:text-white">
                Saved travellers
              </Link>
            </li>
            <li>
              <Link href="/login" className="text-white/80 hover:text-white">
                Sign in
              </Link>
            </li>
          </ul>
        </nav>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-white/50">
            About Tripora
          </h3>
          <p className="mt-4 text-sm leading-relaxed text-white/70">
            Tripora is a travel booking product under development. Train and
            flight results shown here are demonstration data until live provider
            integrations are completed.
          </p>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container py-6 text-sm leading-relaxed text-white/60">
          <p>
            <strong className="font-semibold text-white/80">Honest disclosure:</strong>{" "}
            Train bookings are demo until IRCTC partner approval; flight fares
            are demo/test data; no real ticket or payment is issued in demo
            mode. Real train booking requires an IRCTC-authorised partner, real
            flight booking requires a licensed flight API, and real payments
            require a licensed payment gateway. Providers used in demo mode:
            Duffel (flight test data), Razorpay (payment test mode), Resend
            (email). For a real journey, use the IRCTC link provided on train
            result pages.
          </p>
          <p className="mt-3">
            © {new Date().getFullYear()} Tripora. All rights reserved. Tripora
            is not Indian Railways or IRCTC, and is not an airline.
          </p>
        </div>
      </div>
    </footer>
  );
}
