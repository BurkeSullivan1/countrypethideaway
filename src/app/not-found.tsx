import Link from "next/link";
export default function NotFound() {
  return (
    <section className="section">
      <p className="eyebrow">A LITTLE OFF THE TRAIL</p>
      <h1>Page not found.</h1>
      <p>Let’s get you back to the Hideaway.</p>
      <Link className="button" href="/">
        Return home
      </Link>
    </section>
  );
}
