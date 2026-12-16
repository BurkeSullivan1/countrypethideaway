import Link from "next/link";
import StayGuide from "@/components/StayGuide";
import VisitDetails from "@/components/VisitDetails";
import { notFound } from "next/navigation";
import { services, business } from "@/lib/content";
import { rates } from "@/lib/pricing";
const titles: Record<string, string> = {
  rates: "Thoughtful care. Clear pricing.",
  about: "About our team",
  gallery: "Life at the Hideaway",
  contact: "Come say hello",
  policies: "Policies & frequently asked questions",
  privacy: "Privacy & communication preferences",
};
export function generateStaticParams() {
  return [
    ...services.map((s) => ({ slug: s.slug })),
    ...Object.keys(titles).map((slug) => ({ slug })),
  ];
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return {
    title: titles[slug] || services.find((s) => s.slug === slug)?.label,
  };
}
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const service = services.find((s) => s.slug === slug);
  if (service)
    return (
      <>
        <section className="service-hero section blended-hero">
          <div>
            <p className="eyebrow">{service.label}</p>
            <h1>{service.title}</h1>
            <p className="lead">{service.intro}</p>
            <Link
              className="button"
              href={
                slug === "grooming" ? "/request-grooming" : "/request-a-stay"
              }
            >
              {slug === "grooming" ? "Request Grooming" : "Request a Stay"}
            </Link>
          </div>
          <div className="service-photo"><img src={`/images/${service.image}`} alt={service.alt} /><span>COUNTRY PET HIDEAWAY · REINHOLDS, PA</span></div>
        </section>
        <section className="section two-col">
          <div>
            <h2>Thoughtful details for their visit.</h2>
            {service.details.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
          <aside className="panel">
            <p className="eyebrow">PLAN AHEAD</p>
            <h3>{service.price}</h3>
            <p>
              Published legacy-site rates. Current pricing and service details
              require owner confirmation.
            </p>
            <p>{service.note}</p>
            <Link className="text-link" href="/rates">
              See all rates
            </Link>
            <br />
            <Link className="text-link" href="/policies">
              Read vaccination requirements
            </Link>
          </aside>
        </section>
        <VisitDetails slug={slug} />
        <StayGuide compact={slug === "grooming" || slug === "pool"} />
      </>
    );
  if (!titles[slug]) notFound();
  return (
    <section className="section page-content">
      <p className="eyebrow">COUNTRY PET HIDEAWAY · REINHOLDS, PA</p>
      <h1>{titles[slug]}</h1>
      {slug === "rates" ? (
        <>
          <p className="lead">
            A cozy stay, a fresh groom, a little extra play. Explore our published rates and find the right fit for your companion.
          </p>
          <div className="rate-highlights">
            {[
              ["BOARDING", "One dog", "A countryside home away from home.", "/boarding", "1000024767.jpg"],
              ["GROOMING", "Small dog", "A fresh start, from nose to tail.", "/grooming", "1000007654.jpg"],
              ["POOL", "Swimming session", "Make a little splash in their day.", "/pool", "Pool/Pool1.jpg"],
            ].map(([label, rateLabel, copy, href, photo]) => {
              const rate = rates.find(r => r.label === rateLabel)!;
              return <article className="rate-highlight" key={label}>
                <img src={`/images/${photo}`} alt="" />
                <div><p className="eyebrow">{label}</p><p className="rate-amount">{rate.starting && <small>from </small>}${rate.amount}<small> / {rate.unit}</small></p><p>{copy}</p><Link className="text-link" href={href}>Explore {label.toLowerCase()}</Link></div>
              </article>;
            })}
          </div>
          <nav className="rate-jumps" aria-label="Pricing categories">
            {[...new Set(rates.map(r => r.category))].map(category => <a key={category} href={`#rate-${category.toLowerCase().replaceAll(" ", "-")}`}>{category}</a>)}
          </nav>
          <div className="notice">
            These rates await owner confirmation. Boarding rates are published
            as effective March 1, 2026. We do not calculate stay totals until
            billable-day rules are confirmed.
          </div>
          <div className="rate-menu">
          {[...new Set(rates.map((r) => r.category))].map((category, index) => (
            <section key={category} className="rate-group" id={`rate-${category.toLowerCase().replaceAll(" ", "-")}`}>
              <span className="eyebrow">{String(index + 1).padStart(2, "0")} / THE CARE MENU</span>
              <h2>{category}</h2>
              <table>
                <caption className="sr-only">
                  {category} legacy published prices
                </caption>
                <thead>
                  <tr>
                    <th>Service</th>
                    <th>Published rate</th>
                  </tr>
                </thead>
                <tbody>
                  {rates
                    .filter((r) => r.category === category)
                    .map((r) => (
                      <tr key={r.label}>
                        <td>{r.label}</td>
                        <td>
                          {r.amount === null
                            ? "Ask the team"
                            : `$${r.amount}${r.starting ? " and up" : ""} / ${r.unit}`}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </section>
          ))}
          </div>
          <div className="pricing-notes"><h2>A few things to know.</h2>
          <p>
            Grooming prices vary with coat condition and haircut. Long-haired
            dogs must be blow-dried. Regular exercise-yard play is included in
            boarding.
          </p>
          <p>
            The legacy site lists a 10% active/retired military and police
            discount. Eligibility, scope, and stacking require confirmation.
            Rates for three or more dogs in standard boarding are not published.
          </p>
          <Link className="text-link" href="/policies">
            Payment & cancellation policies
          </Link></div>
          <VisitDetails />
        </>
      ) : null}
      {slug === "about" ? (
        <>
          <p className="lead">
            Meet the people behind your pet’s countryside retreat.
          </p>
          <img className="about-photo" src="/images/1000007314.png"
            alt="A group with a dog beside the Country Pet Hideaway sign"
            width={806} height={984} />
          <div className="team-grid">
            {[
              [
                "Mindy Bohn",
                "Owner",
                "Mindy brings 30 years of experience in grooming and boarding, caring for dogs like her own.",
              ],
              [
                "Randy Bohn",
                "Owner",
                "A veteran and retired dog trainer, Randy keeps the property beautifully maintained for a quiet, relaxing atmosphere.",
              ],
              [
                "Melissa Knecht",
                "Groomer",
                "Melissa’s legacy-site biography describes grooming experience and pet first aid/CPR certification.",
              ],
            ].map(([name, role, copy]) => (
              <article key={name}>
                <p className="eyebrow">{role}</p>
                <h2>{name}</h2>
                <p>{copy}</p>
              </article>
            ))}
          </div>
          <p className="notice">
            Mindy and Randy live on the property and care for dogs like their own.
          </p>
          <h2>Country comforts, considered care.</h2>
          <p>
            Mindy and Randy live on-site. The legacy site describes a 16-acre property,
            heated and air-conditioned buildings, ADT smoke detection and
            temperature monitoring, and an automatic backup generator. These
            details require confirmation before launch.
          </p>
          <Link className="button" href="/contact">
            Arrange a tour
          </Link>
        </>
      ) : null}
      {slug === "about" ? <VisitDetails /> : null}
      {slug === "gallery" ? (
        <>
          <p className="lead">
            Cozy stays, outdoor friends, and a little holiday spirit. A look at
            life at Country Pet Hideaway.
          </p>
          <div className="gallery">
            {[
              ["1000024767.jpg", "Fresh air and friendly faces"],
              ["1000007654.jpg", "A little grooming TLC"],
              ["1000024770.jpg", "Time together at the Hideaway"],
              ["1000007314.png", "A visit at the Hideaway sign"],
              ["Gallery/lilpuppies.jpeg", "Little dogs, cozy comforts"],
              ["Gallery/Cph_chirstmas.jpeg", "Dressed up for the holidays"],
              ["Suites/Suites14.jpg", "The private suites building"],
              [
                "Boarding/Cat/cat1.png",
                "A cat exploring the kitty accommodations",
              ],
              ["Pool/Pool1.jpg", "The indoor dog swimming pool"],
              ["Gallery/Kennel/k1.jpg", "The kennel grounds"],
            ].map(([src, alt]) => (
              <figure key={src}>
                <a href={`/images/${src}`}>
                  <img loading="lazy" src={`/images/${src}`} alt={alt} />
                </a>
                <figcaption>{alt}</figcaption>
              </figure>
            ))}
          </div>
          <p>
            Photography is archived locally. Photo reuse rights and current
            facility appearance await owner approval.
          </p>
        </>
      ) : null}
      {slug === "contact" ? (
        <>
          <p className="lead">
            Planning a stay, a groom, or a tour? We’d love to hear about your
            pet.
          </p>
          <div className="two-col">
            <div>
              <h2>Find us in Reinholds.</h2>
              <p>{business.address}</p>
              <p>
                <a href="tel:6107752876">{business.phone}</a>
                <br />
                <a href={`mailto:${business.email}`}>{business.email}</a>
              </p>
              <p>Please email vaccination records as a PDF. Ask your vet to email
                the PDF to you, then forward it to us. Photos of records do not
                work well.</p>
              <a
                className="text-link"
                href="https://www.google.com/maps/search/?api=1&query=748+Vinemont+Rd+Reinholds+PA+17569"
              >
                Open directions
              </a>
              <p>
                <a href="https://www.facebook.com/countrypethideaway/">
                  Visit our Facebook page
                </a>
              </p>
            </div>
            <div className="panel">
              <h2>Pickup & drop-off</h2>
              <p className="lead">9–10 AM · 7–8 PM</p>
              <p>
                Daily boarding drop-off and pickup, in Eastern time.
                Grooming is by appointment.
              </p>
              <Link href="/policies">See holiday exceptions</Link>
            </div>
          </div>
        </>
      ) : null}
      {slug === "contact" ? <StayGuide /> : null}
      {slug === "policies" ? (
        <>
          <p className="lead">
            A little preparation helps everyone feel at home.
          </p>
          <StayGuide compact />
          <p className="notice">
            These are published legacy-site policies awaiting owner
            confirmation. Please call about unresolved details before making
            plans.
          </p>
          {[
            [
              "Which vaccinations are required?",
              "Dogs: Rabies, Distemper-Parvo, and Bordetella (the legacy site recommends nasal Bordetella). Cats: Distemper and Rabies. The legacy site states pets cannot be accepted without the required vaccinations.",
            ],
            [
              "When should I send vaccination records?",
              "Standard boarding: the boarding page requires records one week before arrival. Private suites: the suites page requires records two weeks before arrival. These policies are kept separate while the owner confirms the deadlines.",
            ],
            [
              "How should I send vaccination records?",
              "Please email shot records as a PDF. The best way is to ask your vet to email the PDF to you, then forward it to us. Photos of records do not work well.",
            ],
            [
              "What should I pack?",
              "Bring your pet’s usual food and feeding instructions. Label toys, bedding, blankets, and other belongings with your pet’s name. Cat litter and dishes are provided according to the legacy site.",
            ],
            [
              "What are the holiday arrival and departure windows?",
              "New Year’s Day, Memorial Day, July 4, and Labor Day: 7–8 PM only. New Year’s Eve and Christmas Eve: 9–10 AM only. Easter, Christmas, and Thanksgiving: the facility remains open, but no pickups or drop-offs. Normal daily windows are 9–10 AM and 7–8 PM Eastern. Overnight occupancy is separate from these windows.",
            ],
            [
              "How do payments and cancellations work?",
              "The legacy site states: credit cards are not accepted; no checks under $150; no refunds for early pickups; 48 hours’ cancellation notice is required to avoid a fee. The fee amount and method of counting billable days need confirmation. No online payments are offered.",
            ],
            [
              "What is the private-suite deposit policy?",
              "The source says: “The condos require a $150 non-refundable deposit with less than 1 week cancellation notice.” This wording is ambiguous. Please contact the team to clarify how deposits and cancellations apply.",
            ],
            [
              "Does a request reserve a space?",
              "No. Every submission starts as Requested. Staff must review availability, accommodation suitability, and care needs before confirming a reservation.",
            ],
            [
              "Can my pet receive medication or extra attention?",
              "The legacy site lists medication administration, extra playtime, and cuddle time for additional unspecified charges. Ask the team to confirm care arrangements and charges. Regular exercise-yard play is included in boarding.",
            ],
          ].map(([q, a]) => (
            <details className="faq" key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </>
      ) : null}
      {slug === "privacy" ? (
        <>
          <p className="lead">
            Your pet’s care details and your communication choices deserve
            thoughtful handling.
          </p>
          <div className="prose">
            <h2>Information in a request</h2>
            <p>
              Request forms collect owner and pet details, requested dates, care
              needs, emergency and veterinarian contacts, and optional
              vaccination records to help staff review the visit. Only provide
              information needed for your pet’s care.
            </p>
            <h2>Private records</h2>
            <p>
              When configured, requests are stored in Supabase and vaccination
              files in private storage. Staff access requires authentication and
              authorization. GHL contact and communication integration is not
              connected in this local build.
            </p>
            <h2>Your communication preferences</h2>
            <p>
              Request-related email permission is separate from optional
              promotional email and SMS permissions. Promotional choices are
              unchecked by default. Declining promotions does not affect your
              request. No automated messages are sent by this build.
            </p>
            <h2>Update your choices</h2>
            <p>
              Call <a href="tel:6107752876">610-775-2876</a> or email{" "}
              <a href={`mailto:${business.email}`}>{business.email}</a> to
              request a correction, ask about your data, or change communication
              preferences. Automated preference management will be available
              after the communication integration is configured.
            </p>
            <h2>Before launch</h2>
            <p>
              This privacy draft requires owner review of retention periods,
              data processors, deletion procedures, and final communication
              disclosures. Do not submit real customer data during development.
            </p>
          </div>
        </>
      ) : null}
    </section>
  );
}
