import { business, siteUrl } from "./content";

const dailyWindow = (opens: string, closes: string) => ({
  "@type": "OpeningHoursSpecification",
  dayOfWeek: [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ],
  opens,
  closes,
});

/** LocalBusiness JSON-LD rendered in the root layout. Hours are the daily boarding drop-off and pickup windows. */
export const localBusiness = {
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  "@id": `${siteUrl}/#business`,
  name: business.name,
  description:
    "Countryside dog and cat boarding, private dog suites, grooming, and an indoor dog pool in Reinholds, PA.",
  url: `${siteUrl}/`,
  telephone: "+1-610-775-2876",
  email: business.email,
  image: `${siteUrl}/images/Suites/Suites14.jpg`,
  address: {
    "@type": "PostalAddress",
    streetAddress: business.street,
    addressLocality: business.city,
    addressRegion: business.region,
    postalCode: business.postalCode,
    addressCountry: "US",
  },
  openingHoursSpecification: [
    dailyWindow("09:00", "10:00"),
    dailyWindow("19:00", "20:00"),
  ],
  hasMap: business.directions,
  sameAs: [business.facebook],
};

/** Serialize for a <script type="application/ld+json"> tag without allowing HTML injection. */
export const jsonLd = (data: unknown) =>
  JSON.stringify(data).replace(/</g, "\\u003c");
