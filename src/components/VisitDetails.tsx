import Link from "next/link";

const stories: Record<string, [string, string, string, string]> = {
  boarding: ["A familiar routine. A fresh-air setting.", "Pack their favorite food, tell us their little habits, and let us get to know the companion you love. From time in the yard to a comfortable place to rest, their stay starts with the details you share.", "1000024770.jpg", "A caregiver sitting with a golden retriever"],
  suites: ["Their own corner of the countryside.", "Furnished rooms in a separate building offer a quieter place to settle in. Bring familiar belongings and ask us about sharing a suite with another dog from your household.", "Suites/Suites14.jpg", "Private suites surrounded by landscaped grounds"],
  grooming: ["Good care is in the little details.", "A fresh coat starts with a conversation. Tell us about your pet’s coat, your preferred style, and anything that helps them feel comfortable. We’ll review the service and appointment with you.", "1000024770.jpg", "A golden retriever with a caregiver at the Hideaway"],
  pool: ["A little movement. A lot of joy.", "Whether you’re asking about a swim during a stay or a separate visit, tell us about your dog’s experience around water. For rehabilitation-related visits, discuss your pet’s needs with your veterinarian and our team.", "Pool/Pool1.jpg", "The indoor swimming pool and access ramp"],
};
export default function VisitDetails({ slug }: { slug?: string }) {
  const story = slug ? stories[slug] : undefined;
  return <>
    {story && <section className="section editorial-story">
      <figure><img loading="lazy" src={`/images/${story[2]}`} alt={story[3]} /><figcaption>A little closer to life at the Hideaway.</figcaption></figure>
      <div><p className="eyebrow">MORE THAN A VISIT</p><h2>{story[0]}</h2><p className="lead">{story[1]}</p><Link className="text-link" href="/gallery">Take a look around</Link></div>
    </section>}
    <section className="visit-steps">
      <div className="section-heading"><div><p className="eyebrow">A WARM WELCOME STARTS HERE</p><h2>From first hello<br />to a happy visit.</h2></div><p>A few thoughtful details make planning easier.</p></div>
      <div className="visit-step-grid">
        {[
          ["01", "Tell us about your pet", "Share your preferred dates, care needs, and the routines that make your pet feel at home."],
          ["02", "Plan it together", "Our team reviews your request and confirms availability, services, and timing with you."],
          ["03", "Get ready for their visit", "Email vaccination records as a PDF. For boarding, pack familiar food and label belongings."],
        ].map(([number, title, copy]) => <article key={number}><span className="step-number">{number}</span><h3>{title}</h3><p>{copy}</p></article>)}
      </div>
      <Link className="text-link" href="/policies">Vaccinations & visit preparation</Link>
    </section>
  </>;
}
