"use client";
import Captcha from "./Captcha";
import { useState } from "react";
import { easternToday } from "@/lib/validation";
export default function RequestForm({
  kind,
  siteKey,
}: {
  kind: "stay" | "grooming";
  siteKey?: string;
}) {
  const [pets, setPets] = useState([0]);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState("");
  const [busy, setBusy] = useState(false);
  const [key, setKey] = useState("");
  const [captchaReset, setCaptchaReset] = useState(0);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const f = new FormData(e.currentTarget);
    const id = key || crypto.randomUUID();
    setKey(id);
    const s = (n: string) => String(f.get(n) || "");
    const b = (n: string) => f.get(n) === "on";
    const payload = {
      idempotencyKey: id,
      kind,
      name: s("name"),
      email: s("email"),
      phone: s("phone"),
      customerType: s("customerType"),
      pets: pets.map((i) => ({
        name: s(`petName${i}`),
        species: s(`species${i}`),
        breed: s(`breed${i}`),
        age: s(`age${i}`),
        care: s(`care${i}`),
      })),
      arrival: s("arrival"),
      ...(kind === "stay"
        ? {
            departure: s("departure"),
            arrivalWindow: s("arrivalWindow"),
            departureWindow: s("departureWindow"),
            accommodation: s("accommodation"),
          }
        : {}),
      pool: b("pool"),
      grooming: b("grooming"),
      emergencyName: s("emergencyName"),
      emergencyPhone: s("emergencyPhone"),
      vet: s("vet"),
      service: s("service"),
      size: s("size"),
      coat: s("coat"),
      policy: b("policy"),
      operationalEmail: b("operationalEmail"),
      marketingEmail: b("marketingEmail"),
      marketingSms: b("marketingSms"),
      website: s("website"),
    };
    const body = new FormData();
    body.set("payload", JSON.stringify(payload));
    body.set("cf-turnstile-response", s("cf-turnstile-response"));
    const file = f.get("document");
    if (file instanceof File && file.size) body.set("document", file);
    try {
      const response = await fetch("/api/requests", { method: "POST", body });
      const result = await response.json();
      if (!response.ok) {
        if (response.status === 409) setKey("");
        throw new Error(result.error || "Unable to submit. Please try again.");
      }
      setReceipt(result.receipt);
    } catch (e) {
      setCaptchaReset((v) => v + 1);
      setError(
        e instanceof Error ? e.message : "Unable to submit. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  if (receipt)
    return (
      <div className="success" role="status">
        <h2>Request received.</h2>
        <p>
          Your status is <strong>Requested</strong>. This is not a confirmed
          reservation or appointment. Staff must review availability and contact
          you.
        </p>
        <p>Reference: {receipt}</p>
      </div>
    );
  const input = (
    name: string,
    label: string,
    type = "text",
    required = true,
  ) => (
    <label>
      {label}
      <input
        name={name}
        type={type}
        required={required}
        maxLength={type === "email" ? 254 : 200}
      />
    </label>
  );
  return (
    <form onSubmit={submit}>
      <fieldset>
        <legend>About you</legend>
        <div className="fields">
          {input("name", "Full name")}
          {input("email", "Email", "email")}
          {input("phone", "Phone", "tel")}
          <label>
            Have you visited before?
            <select name="customerType">
              <option value="new">New customer</option>
              <option value="returning">Returning customer</option>
            </select>
          </label>
        </div>
      </fieldset>
      <fieldset>
        <legend>Your pets</legend>
        {pets.map((i, index) => (
          <div className="pet" key={i}>
            <h3>Pet {index + 1}</h3>
            <div className="fields">
              {input(`petName${i}`, "Pet name")}
              <label>
                Species
                <select name={`species${i}`}>
                  <option value="dog">Dog</option>
                  {kind === "stay" && <option value="cat">Cat</option>}
                </select>
              </label>
              {input(`breed${i}`, "Breed or mix (or unknown)")}
              {input(`age${i}`, "Age (approximate is fine)")}
              <label className="full">
                Care needs, medications, or temperament
                <textarea name={`care${i}`} maxLength={3000} />
              </label>
            </div>
            {pets.length > 1 && (
              <button
                className="text-link secondary"
                type="button"
                onClick={() => setPets(pets.filter((p) => p !== i))}
              >
                Remove pet {index + 1}
              </button>
            )}
          </div>
        ))}
        {pets.length < 6 && (
          <button
            className="button secondary"
            type="button"
            onClick={() => setPets([...pets, Math.max(...pets) + 1])}
          >
            Add another pet
          </button>
        )}
      </fieldset>
      <fieldset>
        <legend>
          {kind === "stay" ? "Plan their stay" : "Plan their groom"}
        </legend>
        <div className="fields">
          <label>
            {kind === "stay" ? "Arrival date" : "Preferred date"}
            <input type="date" name="arrival" min={easternToday()} required />
          </label>
          {kind === "stay" ? (
            <>
              <label>
                Departure date
                <input
                  type="date"
                  name="departure"
                  min={easternToday()}
                  required
                />
              </label>
              {["arrival", "departure"].map((k) => (
                <label key={k}>
                  {k === "arrival" ? "Arrival" : "Departure"} window (Eastern)
                  <select name={`${k}Window`}>
                    <option value="morning">9–10 AM</option>
                    <option value="evening">7–8 PM</option>
                  </select>
                </label>
              ))}
              <label className="full">
                Accommodation preference
                <select name="accommodation">
                  <option value="standard">Standard boarding</option>
                  <option value="suite">Private dog suite</option>
                </select>
              </label>
              <label className="check">
                <input type="checkbox" name="pool" />
                Request pool time
              </label>
              <label className="check">
                <input type="checkbox" name="grooming" />
                Request grooming
              </label>
              <p className="full">
                Holiday restrictions apply to pickups and drop-offs. The team
                will confirm applicable days and availability.
              </p>
            </>
          ) : (
            <>
              <label>
                Requested service
                <select name="service">
                  <option>Full groom</option>
                  <option>Bath and blow dry</option>
                  <option>Nail care</option>
                  <option>Other — discuss with groomer</option>
                </select>
              </label>
              {input("size", "Pet size(s)")}
              <label className="full">
                Coat condition, haircut, and alternate dates
                <textarea name="coat" required maxLength={1000} />
              </label>
              <p className="full">
                The team will confirm appointment duration and time. Boarding
                pickup windows do not apply to grooming appointments.
              </p>
            </>
          )}
        </div>
      </fieldset>
      <fieldset>
        <legend>Care contacts & records</legend>
        <div className="fields">
          {input("emergencyName", "Emergency contact", "text", kind === "stay")}
          {input("emergencyPhone", "Emergency phone", "tel", kind === "stay")}
          {input("vet", "Veterinarian name and phone", "text", kind === "stay")}
          <label className="full">
            Vaccination record (optional)
            <input
              type="file"
              name="document"
              accept="application/pdf,image/jpeg,image/png"
            />
            <small>
              PDF, JPEG, or PNG, up to 5 MB. Quarantined until a clean security
              scan; authorized staff access only. You can arrange record
              delivery with the team if your file is not ready.
            </small>
          </label>
        </div>
      </fieldset>
      <fieldset>
        <legend>Policies & communication</legend>
        <p>
          Read the{" "}
          <a href="/policies" target="_blank" rel="noreferrer">
            policies and vaccination requirements
          </a>{" "}
          and{" "}
          <a href="/privacy" target="_blank" rel="noreferrer">
            privacy draft
          </a>
          .
        </p>
        <label className="check">
          <input required type="checkbox" name="policy" />I acknowledge the
          published policies and understand this is a request, subject to staff
          approval and clarification of unresolved terms.
        </label>
        <label className="check">
          <input type="checkbox" name="operationalEmail" />
          Email me about this request and required care records.
        </label>
        <label className="check">
          <input type="checkbox" name="marketingEmail" />
          Optional: send me promotional email from Country Pet Hideaway. I can
          withdraw this preference by contacting the team.
        </label>
        <label className="check">
          <input type="checkbox" name="marketingSms" />
          Optional: record my interest in promotional texts. Live SMS enrollment
          will require an approved disclosure after provider setup.
        </label>
        <p>
          No automated messages are sent by this local build. Promotional
          preferences do not affect your request.
        </p>
      </fieldset>
      <div hidden aria-hidden="true">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <Captcha siteKey={siteKey} resetKey={captchaReset} />
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button className="button" disabled={busy}>
        {busy
          ? "Submitting…"
          : kind === "stay"
            ? "Submit Stay Request"
            : "Submit Grooming Request"}
      </button>
      <p>
        <small>
          Submitting does not confirm a reservation. During development, use
          test information only.
        </small>
      </p>
    </form>
  );
}
