import Link from "next/link";
import type { Metadata } from "next";
import { Clock3, Mail, MapPin, Navigation, Phone } from "lucide-react";
import { business } from "@/lib/content";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Call Country Pet Hideaway at 610-775-2876 or email us to book boarding, private suites, grooming, or the dog pool. 748 Vinemont Rd, Reinholds, PA 17569.",
  alternates: { canonical: "/contact" },
};

export default function Contact() {
  return (
    <section className="section page-content contact-page">
      <p className="eyebrow">COUNTRY PET HIDEAWAY · REINHOLDS, PA</p>
      <h1>Come say hello</h1>
      <p className="lead">
        Planning a stay, a groom, or a swim? Give us a call. We’d love to hear
        about your pet.
      </p>

      <div className="contact-actions">
        <a className="button contact-call" href={business.tel}>
          <Phone size={20} aria-hidden="true" /> Call {business.phone}
        </a>
        <a
          className="button contact-directions"
          href={business.directions}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Navigation size={18} aria-hidden="true" /> Get Directions
        </a>
      </div>

      <div className="contact-grid">
        <div className="contact-details">
          <article className="contact-card">
            <Phone aria-hidden="true" />
            <div>
              <h2>Call us</h2>
              <a className="contact-phone" href={business.tel}>
                {business.phone}
              </a>
              <p>The best way to book a stay or a grooming appointment.</p>
            </div>
          </article>
          <article className="contact-card">
            <Mail aria-hidden="true" />
            <div>
              <h2>Email</h2>
              <a href={`mailto:${business.email}`}>{business.email}</a>
              <p>
                Please email vaccination records as a PDF. Ask your vet to email
                the PDF to you, then forward it to us. Photos of records do not
                work well.
              </p>
            </div>
          </article>
          <article className="contact-card">
            <MapPin aria-hidden="true" />
            <div>
              <h2>Visit</h2>
              <address>
                {business.street}
                <br />
                {business.city}, {business.region} {business.postalCode}
              </address>
              <p>Want to see the Hideaway first? Call to arrange a visit.</p>
              <a href={business.facebook}>Visit our Facebook page</a>
            </div>
          </article>
        </div>

        <aside className="arrival-times contact-hours">
          <Clock3 size={26} aria-hidden="true" />
          <h2>Boarding drop-off & pickup</h2>
          <p className="time-window">
            9–10 <span>AM</span>
          </p>
          <p className="time-divider">and</p>
          <p className="time-window">
            7–8 <span>PM</span>
          </p>
          <p>Daily · Eastern time</p>
          <p className="arrival-fine">Grooming is by appointment.</p>
          <Link href="/policies#holiday-hours">View holiday hours</Link>
        </aside>
      </div>

      <div className="contact-map">
        <iframe
          src={business.mapEmbed}
          title="Map showing Country Pet Hideaway at 748 Vinemont Rd, Reinholds, PA"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
      </div>
      <a
        className="text-link"
        href={business.directions}
        target="_blank"
        rel="noopener noreferrer"
      >
        Get directions in Google Maps
      </a>
    </section>
  );
}
