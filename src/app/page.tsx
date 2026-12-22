import Link from "next/link";
import Image from "next/image";
import StayGuide from "@/components/StayGuide";
import HeroVideo from "@/components/HeroVideo";
import { services, business } from "@/lib/content";
import { Sun, House, Heart } from "lucide-react";
export const metadata = { alternates: { canonical: "/" } };
export default function Home() {
  return (
    <>
      <section className="hero hero-with-video">
        <HeroVideo />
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
            <a className="button" href={business.tel}>
              Call to Book
            </a>
            <Link className="text-link" href="/contact">
              Contact Us
            </Link>
          </div>
          <div className="hero-note">
            <Paw /> For dogs, cats, and the people who love them.
          </div>
        </div>
      </section>
      <div className="qualities">
        <span>
          <Sun />
          16 acres of countryside
        </span>
        <span>
          <House />
          Owners living on-site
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
              <img loading="lazy" src={`/images/${s.cardImage}`} alt={s.cardAlt} />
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
          src="/images/1000024770.jpg"
          alt="A caregiver with a golden retriever at Country Pet Hideaway"
        />
        <div>
          <p className="eyebrow">A PLACE TO FEEL GOOD ABOUT</p>
          <h2>
            Come for a visit.
            <br />
            Get to know the Hideaway.
          </h2>
          <p>
            Mindy brings more than 40 years of kennel management and grooming
            experience. She and Randy, an 82nd Airborne veteran and retired dog
            trainer, live right here on the property and care for every dog like
            their own.
          </p>
          <p>
            Randy looks after the grounds and ponds, keeping everything updated
            and safe for the pets. Call us to arrange a visit and see the
            Hideaway.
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
            A cozy afternoon, a new friend, a little outdoor play. Get a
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
          <Image
            src="/images/Gallery/Dogs/two-hounds-sharing-a-bed.jpg"
            alt="A brindle hound and a white hound curled up together on a large dog bed"
            width={2000}
            height={1924}
            loading="lazy"
            sizes="(min-width: 1280px) 620px, (min-width: 601px) 50vw, 90vw"
          />
          <span>Bedtime for two</span>
        </Link>
      </section>
      <StayGuide compact />
      <section className="section planning">
        <div>
          <p className="eyebrow">BEFORE YOU PACK THEIR BAG</p>
          <h2>
            A little planning.
            <br />A smoother stay.
          </h2>
          <p>
            Every booking begins with a phone call. We’ll go over your pet’s
            needs and confirm availability with you.
          </p>
        </div>
        <div className="planning-list">
          <Link href="/rates">
            <h3>Simple, clear rates</h3>
            <p>See our current rates and ask about your pet’s needs.</p>
          </Link>
          <Link href="/policies">
            <h3>Vaccinations & what to bring</h3>
            <p>Prepare records, familiar food, and labeled belongings.</p>
          </Link>
          <Link href="/contact">
            <h3>Arrival & departure windows</h3>
            <p>Daily, 9–10 AM and 7–8 PM. Grooming by appointment.</p>
          </Link>
        </div>
      </section>
    </>
  );
}
function Paw() {
  return <Heart size={16} />;
}
