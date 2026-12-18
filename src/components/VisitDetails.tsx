import Link from "next/link";

const stories: Record<string, [string, string, string, string]> = {
  boarding: ["A familiar routine. A fresh-air setting.", "Pack their favorite food, tell us their little habits, and let us get to know the companion you love. From time in the yard to a comfortable place to rest, their stay starts with the details you share.", "Boarding/Cat/cat9.jpg", "Cats resting together beside a sunny window"],
  suites: ["Their own corner of the countryside.", "Furnished rooms in a separate building offer a quieter place to settle in. Bring familiar belongings and ask us about sharing a suite with another dog from your household.", "Suites/Suites17.jpg", "The hallway connecting private suite rooms"],
  grooming: ["Good care is in the little details.", "A fresh coat starts with a conversation. Tell us about your pet’s coat, your preferred style, and anything that helps them feel comfortable. We’ll go over the service and set up an appointment with you.", "Grooming/Grooming22.jpg", "A groomer with a freshly groomed white poodle"],
  pool: ["A little movement. A lot of joy.", "Whether you’re asking about a swim during a stay or a separate visit, tell us about your dog’s experience around water. For rehabilitation-related visits, discuss your pet’s needs with your veterinarian and our team.", "Pool/Pool10.jpg", "A dog entering the swimming pool with a person nearby"],
};
export default function VisitDetails({ slug }: { slug?: string }) {
  const story = slug ? stories[slug] : undefined;
  return <>
    {story && <section className="section editorial-story">
      <figure><img loading="lazy" src={`/images/${story[2]}`} alt={story[3]} /></figure>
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
