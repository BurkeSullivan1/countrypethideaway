import type { Metadata } from "next";
import Link from "next/link";
import { PawPrint, Phone } from "lucide-react";
import { nav, business } from "@/lib/content";
import "./globals.css";
import MobileNav from "@/components/MobileNav";
export const metadata: Metadata = {
  title: {
    default: "Country Pet Hideaway | Boarding & Grooming in Reinholds, PA",
    template: "%s | Country Pet Hideaway",
  },
  description:
    "Discover countryside dog and cat boarding, private dog suites, grooming, and a dog pool in Reinholds, PA. Request a stay with Country Pet Hideaway.",
  robots: { index: false, follow: false },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <div className="topbar">
          <span>A countryside retreat in Reinholds, Pennsylvania</span>
          <a href="tel:6107752876">
            <Phone size={13} /> {business.phone}
          </a>
        </div>
        <header>
          <Link href="/" className="brand">
            <PawPrint size={34} />
            <span>
              Country Pet <b>Hideaway</b>
              <small>BOARDING · GROOMING · A LITTLE COUNTRY AIR</small>
            </span>
          </Link>
          <nav aria-label="Main navigation" className="desktop-nav">
            {nav.slice(0, 6).map(([name, url]) => (
              <Link key={url} href={url}>
                {name}
              </Link>
            ))}
          </nav>
          <Link className="button compact" href="/request-a-stay">
            Request a Stay
          </Link>
          <MobileNav />
        </header>
        <main id="main">{children}</main>
        <section className="closing">
          <div>
            <p className="eyebrow">LET’S PLAN THEIR NEXT VISIT</p>
            <h2>
              A getaway for you.
              <br />A hideaway for them.
            </h2>
          </div>
          <div>
            <Link className="button light" href="/request-a-stay">
              Request a Stay
            </Link>
            <p>
              Prefer a conversation? <a href="tel:6107752876">610-775-2876</a>
            </p>
          </div>
        </section>
        <footer>
          <div>
            <Link href="/" className="footer-brand">
              Country Pet Hideaway
            </Link>
            <p>
              748 Vinemont Rd
              <br />
              Reinholds, PA 17569
            </p>
            <a href="tel:6107752876">610-775-2876</a>
            <br />
            <a href={`mailto:${business.email}`}>{business.email}</a>
          </div>
          <div>
            <h3>Explore</h3>
            {nav.map(([n, u]) => (
              <Link key={u} href={u}>
                {n}
              </Link>
            ))}
          </div>
          <div>
            <h3>Plan your visit</h3>
            <Link href="/policies">Policies & vaccination requirements</Link>
            <Link href="/request-grooming">Request Grooming</Link>
            <Link href="/privacy">Privacy & communication preferences</Link>
            <Link href="/dashboard">Staff sign in</Link>
            <a href="https://www.facebook.com/countrypethideaway/">Facebook</a>
          </div>
          <p className="footer-note">
            Local review build · Content, rates, policies, and photo reuse await
            owner approval. Please call to confirm current details.
          </p>
        </footer>
      </body>
    </html>
  );
}
