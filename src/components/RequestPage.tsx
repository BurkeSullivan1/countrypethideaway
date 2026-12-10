import RequestForm from "./RequestForm";
export default function RequestPage({ kind }: { kind: "stay" | "grooming" }) {
  const configured = Boolean(
    process.env.SUPABASE_URL &&
    process.env.SUPABASE_SERVICE_ROLE_KEY &&
    process.env.RATE_LIMIT_HMAC_SECRET,
  );
  return (
    <section className="section request-page">
      <div className="request-intro">
        <p className="eyebrow">LET’S PLAN SOMETHING LOVELY</p>
        <h1>
          {kind === "stay"
            ? "A little getaway starts here."
            : "A little pampering starts here."}
        </h1>
        <p>
          Tell us about your companion, one step at a time.
          <br />
          We’ll review the details and get in touch.
        </p>
      </div>
      {!configured && (
        <p className="notice wizard-setup">
          Online intake is awaiting secure setup. You can explore the steps, but
          requests cannot be saved yet. Call{" "}
          <a href="tel:6107752876">610-775-2876</a> to discuss a visit.
        </p>
      )}
      <RequestForm kind={kind} siteKey={process.env.TURNSTILE_SITE_KEY} />
    </section>
  );
}
