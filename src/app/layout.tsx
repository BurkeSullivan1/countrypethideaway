import type { Metadata } from "next";
import Link from "next/link";
import { Phone } from "lucide-react";
import { nav, business, siteUrl } from "@/lib/content";
import { localBusiness, jsonLd } from "@/lib/structured-data";
import "./globals.css";
import AnimalMark from "@/components/AnimalMark";
import DesktopNav from "@/components/DesktopNav";
import MobileNav from "@/components/MobileNav";
const description =
  "Countryside dog and cat boarding, private dog suites, grooming, and a dog pool in Reinholds, PA. Call Country Pet Hideaway at 610-775-2876 to book.";
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Country Pet Hideaway | Boarding & Grooming in Reinholds, PA",
    template: "%s | Country Pet Hideaway",
  },
  description,
  openGraph: {
    type: "website",
    siteName: "Country Pet Hideaway",
    locale: "en_US",
    title: "Country Pet Hideaway | Boarding & Grooming in Reinholds, PA",
    description,
    images: [
      {
        url: "/images/Suites/Suites14.jpg",
        alt: "The private suites building at Country Pet Hideaway",
      },
    ],
  },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLd(localBusiness) }}
        />
        <a className="skip" href="#main">
          Skip to content
        </a>
        <div className="topbar">
          <span>A countryside retreat in Reinholds, Pennsylvania</span>
          <a href={business.tel}>
            <Phone size={13} /> {business.phone}
          </a>
        </div>
        <header>
          <Link href="/" className="brand">
            <AnimalMark />
            <span>
              Country Pet <b>Hideaway</b>
              <small>BOARDING · GROOMING · A LITTLE COUNTRY AIR</small>
            </span>
          </Link>
          <DesktopNav />
          <a className="button compact header-call" href={business.tel}>
            <span className="call-short">Call to Book</span>
            <span className="call-long">Call {business.phone}</span>
          </a>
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
            <a className="button light" href={business.tel}>
              <Phone size={17} aria-hidden="true" /> Call {business.phone}
            </a>
            <p>
              Prefer email or directions?{" "}
              <Link href="/contact">Visit our contact page</Link>
            </p>
          </div>
        </section>
        <footer>
          <div>
            <Link href="/" className="footer-brand">
              <AnimalMark /> Country Pet Hideaway
            </Link>
            <p>
              748 Vinemont Rd
              <br />
              Reinholds, PA 17569
            </p>
            <a href={business.tel}>{business.phone}</a>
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
            <Link href="/policies#holiday-hours">Holiday hours</Link>
            <a
              href={business.directions}
              target="_blank"
              rel="noopener noreferrer"
            >
              Get directions
            </a>
            <a href={business.facebook}>Facebook</a>
          </div>
        </footer>
      </body>
    </html>
  );
}
