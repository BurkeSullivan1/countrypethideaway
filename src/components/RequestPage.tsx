import RequestForm from "./RequestForm";
export default function RequestPage({ kind }: { kind: "stay" | "grooming" }) {
  const configured = Boolean(
    process.env.SUPABASE_URL &&
    process.env.SUPABASE_SERVICE_ROLE_KEY &&
    process.env.RATE_LIMIT_HMAC_SECRET,
  );
  return (
    <section className="section page-content">
      <p className="eyebrow">A LITTLE PLANNING FOR THEIR NEXT VISIT</p>
      <h1>{kind === "stay" ? "Request a Stay" : "Request Grooming"}</h1>
      <p className="lead">
        Tell us about your companion. Our team will review your request and
        confirm the details with you.
      </p>
      {!configured && (
        <p className="notice">
          Online intake is awaiting secure backend setup. This form cannot save
          requests yet. Please call <a href="tel:6107752876">610-775-2876</a> to
          discuss a visit.
        </p>
      )}
      <div className="form-layout">
        <RequestForm kind={kind} siteKey={process.env.TURNSTILE_SITE_KEY} />
        <aside className="panel">
          <h3>A request is the first step.</h3>
          <p>Availability and any final price must be confirmed by staff.</p>
          <h3>Have records ready.</h3>
          <p>
            Standard boarding: one week ahead.
            <br />
            Private suites: two weeks ahead.
          </p>
          <p>
            These legacy deadlines and other policies await owner confirmation.
          </p>
          <h3>Prefer to call?</h3>
          <a href="tel:6107752876">610-775-2876</a>
        </aside>
      </div>
    </section>
  );
}
