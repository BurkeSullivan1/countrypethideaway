import Link from "next/link";
import Image from "next/image";

// Photos added for the 2026 refresh are served through next/image; the rest stay plain.
const optimized: Record<string, { width: number; height: number; focus: string }> = {
  "Gallery/Dogs/two-small-dogs-in-suite.jpg": { width: 1500, height: 2000, focus: "center 80%" },
};

const stories: Record<string, [string, string, string, string]> = {
  boarding: ["A familiar routine. A fresh-air setting.", "Pack their favorite food, tell us their little habits, and let us get to know the companion you love. From time in the yard to a comfortable place to rest, their stay starts with the details you share.", "Boarding/Cat/cat9.jpg", "Cats resting together beside a sunny window"],
  suites: ["Their own corner of the countryside.", "Furnished rooms in a separate building offer a quieter place to settle in. Bring familiar belongings and ask us about sharing a suite with another dog from your household.", "Gallery/Dogs/two-small-dogs-in-suite.jpg", "Two small dogs in a private suite with a raised bed, a dog-print wall border, and a television"],
  grooming: ["Good care is in the little details.", "A fresh coat starts with a conversation. Tell us about your pet’s coat, your preferred style, and anything that helps them feel comfortable. We’ll go over the service and set up an appointment with you.", "Grooming/Grooming22.jpg", "A groomer with a freshly groomed white poodle"],
  pool: ["A little movement. A lot of joy.", "Whether you’re asking about a swim during a stay or a separate visit, tell us about your dog’s experience around water. For rehabilitation-related visits, discuss your pet’s needs with your veterinarian and our team.", "Pool/Pool10.jpg", "A dog entering the swimming pool with a person nearby"],
};
export default function VisitDetails({ slug }: { slug?: string }) {
  const story = slug ? stories[slug] : undefined;
  return <>
    {story && <section className="section editorial-story">
      <figure>
        {optimized[story[2]] ? (
          <Image
            src={`/images/${story[2]}`}
            alt={story[3]}
            width={optimized[story[2]].width}
            height={optimized[story[2]].height}
            loading="lazy"
            sizes="(min-width: 1280px) 540px, (min-width: 901px) 44vw, 90vw"
            style={{ objectPosition: optimized[story[2]].focus }}
          />
        ) : (
          <img loading="lazy" src={`/images/${story[2]}`} alt={story[3]} />
        )}
      </figure>
      <div><p className="eyebrow">MORE THAN A VISIT</p><h2>{story[0]}</h2><p className="lead">{story[1]}</p><Link className="text-link" href="/gallery">Take a look around</Link></div>
    </section>}
    <section className="visit-steps">
      <div className="section-heading"><div><p className="eyebrow">A WARM WELCOME STARTS HERE</p><h2>From first hello<br />to a happy visit.</h2></div><p>A few thoughtful details make planning easier.</p></div>
      <div className="visit-step-grid">
        {[
          ["01", "Give us a call", "Call 610-775-2876 to tell us about your pet, your preferred dates, and the routines that make them feel at home."],
          ["02", "We’ll plan it together", "We’ll go over your pet’s needs and confirm your dates, services, and timing with you."],
          ["03", "Get ready for their visit", "Email vaccination records as a PDF. For boarding, pack familiar food and label belongings."],
        ].map(([number, title, copy]) => <article key={number}><span className="step-number">{number}</span><h3>{title}</h3><p>{copy}</p></article>)}
      </div>
      <Link className="text-link" href="/policies">Vaccinations & visit preparation</Link>
    </section>
  </>;
}
