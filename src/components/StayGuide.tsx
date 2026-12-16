import Link from "next/link";
import { Clock3, FileText, ShoppingBag, HeartHandshake } from "lucide-react";
import { business } from "@/lib/content";

export default function StayGuide({ compact = false }: { compact?: boolean }) {
  return <section className="stay-guide" aria-label="Planning your pet’s visit">
    <div className="arrival-panel">
      <div><p className="eyebrow">ARRIVE WITH A LITTLE PEACE OF MIND</p><h2>Good days start<br />with a good plan.</h2><p>Everything you need to prepare for your pet’s countryside stay, from their first hello to the trip home.</p><Link className="text-link" href="/contact">Find us in Reinholds</Link></div>
      <div className="arrival-times"><Clock3 size={26} aria-hidden="true" /><h3>Boarding drop-off & pickup</h3><p className="time-window">9–10 <span>AM</span></p><p className="time-divider">and</p><p className="time-window">7–8 <span>PM</span></p><p>Daily · Eastern time</p><p className="arrival-fine">Grooming is by appointment. Holiday exceptions apply; check the holiday schedule before making travel plans.</p><Link href="/policies">View holiday hours & policies</Link></div>
    </div>
    {!compact && <>
      <div className="packing-heading"><p className="eyebrow">BEFORE YOU PACK THEIR BAG</p><h2>Familiar comforts.<br />Helpful details.</h2><p>Tell us what makes your pet feel at home so we can plan their care together.</p></div>
      <div className="packing-grid">
        <article><ShoppingBag aria-hidden="true" /><h3>Food & familiar belongings</h3><p>Bring your pet’s usual food and clear feeding instructions. Label toys, bedding, blankets, and other belongings with your pet’s name.</p><p>Cat litter and dishes are provided. Ask us about anything else you would like to bring.</p></article>
        <article><HeartHandshake aria-hidden="true" /><h3>Care notes & contacts</h3><p>Share medication needs, feeding routines, and anything that may help your pet settle in. Include your veterinarian’s details and an emergency contact in your request.</p><p>Medication administration and extra attention may carry additional charges. Confirm arrangements with the team before arrival.</p></article>
        <article><FileText aria-hidden="true" /><h3>Vaccination records</h3><p>Please send shot records as a PDF. Ask your veterinarian to email the PDF to you, then forward it to us. Photos of records do not work well.</p><a href={`mailto:${business.email}`}>Email vaccination records</a><p className="record-deadline">Published deadlines: one week before standard boarding; two weeks before a private-suite stay. Confirm the deadline for your visit with us.</p></article>
      </div>
      <div className="stay-questions"><div><p className="eyebrow">THE DETAILS THAT MATTER</p><h2>A few questions<br />before you go.</h2><p>Need help planning? Call <a href="tel:6107752876">{business.phone}</a>.</p></div><div>
        {[
          ["Which shots does my pet need?", "Published requirements are Rabies, Distemper-Parvo, and Bordetella for dogs, and Distemper and Rabies for cats. Please confirm current requirements with the team before arrival; pets must have the required vaccinations."],
          ["Is my stay booked when I send a request?", "A request does not reserve a space. Our team reviews dates, accommodation, and care needs, then contacts you to confirm arrangements. Please wait for confirmation before planning your drop-off."],
          ["What if my travel plans change?", "Call us to discuss changes to your dates or pickup plans. Please review the cancellation and payment policies before your stay. The published cancellation policy asks for 48 hours’ notice; suite deposit terms need clarification with the team."],
          ["What should I know about pickup day?", "Plan to collect your pet during the daily 9–10 AM or 7–8 PM window, unless a holiday exception applies. Confirm charges and payment arrangements with the team, and remember to collect your pet’s food, bedding, and other belongings."],
        ].map(([q,a]) => <details className="faq" key={q}><summary>{q}</summary><p>{a}</p></details>)}
      </div></div>
    </>}
  </section>;
}
