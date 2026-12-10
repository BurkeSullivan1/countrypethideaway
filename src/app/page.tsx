import Link from "next/link";
import { services } from "@/lib/content";
import { Sun, House, Heart } from "lucide-react";
export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">COUNTRY AIR. COMFORTABLE CARE.</p>
          <h1>
            Their own little
            <br />
            <em>country getaway.</em>
          </h1>
          <p>
            Room to romp, a cozy place to rest, and a warm welcome. Discover
            boarding and grooming tucked into the countryside of Reinholds, PA.
          </p>
          <div className="actions">
            <Link className="button" href="/request-a-stay">
              Request a Stay
            </Link>
            <Link className="text-link" href="/request-grooming">
              Request Grooming
            </Link>
          </div>
          <div className="hero-note">
            <Paw /> For dogs, cats, and the people who love them.
          </div>
        </div>
        <div className="hero-image">
          <img
            src="/images/Gallery/cute3dogs.jpeg"
            alt="Three dogs looking up together in the outdoor yard"
            fetchPriority="high"
          />
          <span className="photo-caption">
            A little glimpse of life at the Hideaway
          </span>
        </div>
      </section>
      <div className="qualities">
        <span>
          <Sun />
          16 acres of countryside
        </span>
        <span>
          <House />
          Owners living on-site*
        </span>
        <span>
          <Heart />
          Space for dogs & cats
        </span>
      </div>
      <section className="section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">MAKE THEM FEEL AT HOME</p>
            <h2>A stay that suits your pet.</h2>
          </div>
          <p>
            From playful days to peaceful nights,
            <br />
            find their kind of hideaway.
          </p>
        </div>
        <div className="service-grid">
          {services.map((s) => (
            <Link className="service-card" href={`/${s.slug}`} key={s.slug}>
              <img loading="lazy" src={`/images/${s.image}`} alt={s.alt} />
              <div>
                <h3>{s.label}</h3>
                <p>
                  {s.slug === "boarding"
                    ? "Familiar comforts and fresh-air play."
                    : s.slug === "suites"
                      ? "A peaceful space to call their own."
                      : s.slug === "grooming"
                        ? "A little pampering, from nose to tail."
                        : "A splash of something special."}
                </p>
                <span>Explore {s.slug === "pool" ? "the pool" : s.slug}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>
      <section className="story section">
        <img
          loading="lazy"
          src="/images/Suites/Suites14.jpg"
          alt="Landscaped grounds and a boarding building at Country Pet Hideaway"
        />
        <div>
          <p className="eyebrow">A PLACE TO FEEL GOOD ABOUT</p>
          <h2>
            Come for a visit.
            <br />
            Get to know the Hideaway.
          </h2>
          <p>
            Randy and Mindy Bohn welcome you to a pet retreat on a 16-acre
            property. The legacy site describes comfortable, climate-controlled
            buildings and outdoor play yards used throughout the day.
          </p>
          <p>
            We encourage a tour so you can see where your companion will spend
            their time. Call us to arrange a visit.
          </p>
          <Link className="text-link" href="/about">
            Meet the people behind the care
          </Link>
        </div>
      </section>
      <section className="section gallery-feature">
        <div>
          <p className="eyebrow">LITTLE MOMENTS AT THE HIDEAWAY</p>
          <h2>
            Big personalities.
            <br />
            Familiar faces.
          </h2>
          <p>
            A cozy afternoon, a new friend, a little holiday spirit. Get a
            glimpse of the pets who make the Hideaway feel like home.
          </p>
          <Link className="text-link" href="/gallery">
            See more moments in our gallery
          </Link>
        </div>
        <Link
          href="/gallery"
          className="gallery-feature-photo"
          aria-label="Explore the photo gallery"
        >
          <img
            loading="lazy"
            src="/images/Gallery/Cph_chirstmas.jpeg"
            alt="Three curly-coated dogs wearing festive hats in front of a Christmas backdrop"
            width={972}
            height={781}
          />
          <span>All dressed up for the holidays</span>
        </Link>
      </section>
      <section className="section planning">
        <div>
          <p className="eyebrow">BEFORE YOU PACK THEIR BAG</p>
          <h2>
            A little planning.
            <br />A smoother stay.
          </h2>
          <p>
            Every booking begins with a request. Our team will review your pet’s
            needs and confirm availability with you.
          </p>
          <small>
            *Facility details and owner on-site status are awaiting owner
            confirmation.
          </small>
        </div>
        <div className="planning-list">
          <Link href="/rates">
            <h3>Simple, published rates</h3>
            <p>View legacy-site pricing and ask about your pet’s needs.</p>
          </Link>
          <Link href="/policies">
            <h3>Vaccinations & what to bring</h3>
            <p>Prepare records, familiar food, and labeled belongings.</p>
          </Link>
          <Link href="/contact">
            <h3>Arrival & departure windows</h3>
            <p>9–10 AM and 7–8 PM, with holiday exceptions.</p>
          </Link>
        </div>
      </section>
    </>
  );
}
function Paw() {
  return <Heart size={16} />;
}
