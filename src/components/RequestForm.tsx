"use client";
import { useEffect, useRef, useState } from "react";
import {
  PawPrint,
  Check,
  CalendarDays,
  Heart,
  ShieldCheck,
} from "lucide-react";
import Captcha from "./Captcha";
import { allowedWindows, easternToday, requestSchema } from "@/lib/validation";
type Pet = {
  id: number;
  name: string;
  species: "dog" | "cat";
  breed: string;
  age: string;
  care: string;
  needsCare: boolean;
};
const newPet = (id: number): Pet => ({
  id,
  name: "",
  species: "dog",
  breed: "",
  age: "",
  care: "",
  needsCare: false,
});
export default function RequestForm({
  kind,
  siteKey,
}: {
  kind: "stay" | "grooming";
  siteKey?: string;
}) {
  const [values, setValues] = useState<Record<string, string>>({
    name: "",
    email: "",
    phone: "",
    customerType: "new",
    arrival: "",
    departure: "",
    arrivalWindow: "morning",
    departureWindow: "morning",
    accommodation: "standard",
    service: "Full groom",
    size: "",
    coat: "",
    emergencyName: "",
    emergencyPhone: "",
    vet: "",
  });
  const [pets, setPets] = useState<Pet[]>([newPet(0)]),
    [pool, setPool] = useState(false),
    [grooming, setGrooming] = useState(false);
  const [step, setStep] = useState("you"),
    [direction, setDirection] = useState("forward"),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [receipt, setReceipt] = useState("");
  const [file, setFile] = useState<File | null>(null),
    [uploadNow, setUploadNow] = useState(false),
    [policy, setPolicy] = useState(false),
    [operationalEmail, setOperationalEmail] = useState(false),
    [marketingEmail, setMarketingEmail] = useState(false),
    [marketingSms, setMarketingSms] = useState(false),
    [captchaReset, setCaptchaReset] = useState(0);
  const key = useRef(""),
    form = useRef<HTMLFormElement>(null),
    heading = useRef<HTMLHeadingElement>(null),
    navigated = useRef(false),
    submitting = useRef(false);
  const hasDogs = pets.some((p) => p.species === "dog"),
    hasCats = pets.some((p) => p.species === "cat");
  const steps = [
    {
      id: "you",
      label: "You",
      title: "First, let’s meet you.",
      hint: "A few details so our team can get in touch.",
    },
    ...pets.map((p, i) => ({
      id: `pet-${p.id}`,
      label: "Pets",
      title: p.name ? `A little about ${p.name}.` : `Who’s coming along?`,
      hint: `Pet ${i + 1} of ${pets.length}. Tell us what makes them, them.`,
    })),
    {
      id: "visit",
      label: "Visit",
      title:
        kind === "stay"
          ? "Find their kind of hideaway."
          : "What kind of pampering?",
      hint:
        kind === "stay"
          ? "Choose a preference. Our team will confirm the right arrangement."
          : "Choose the service you’d like to request.",
    },
    {
      id: "dates",
      label: "Visit",
      title:
        kind === "stay" ? "When are they visiting?" : "When works for you?",
      hint:
        kind === "stay"
          ? "Pick your preferred dates and arrival windows."
          : "Choose a preferred date. The team will arrange the appointment time.",
    },
    ...(kind === "stay" && hasDogs
      ? [
          {
            id: "extras",
            label: "Visit",
            title: "A little something extra?",
            hint: "Optional requests for the dogs in your party. Staff will confirm suitability and any charges.",
          },
        ]
      : []),
    ...(kind === "grooming" || (grooming && hasDogs)
      ? [
          {
            id: "groom-details",
            label: "Visit",
            title: "Let’s tailor their groom.",
            hint: "Help the groomer understand their size, coat, and preferred style.",
          },
        ]
      : []),
    {
      id: "contacts",
      label: "Care",
      title: "Who can we call about their care?",
      hint:
        kind === "stay"
          ? "An emergency contact and veterinarian help us prepare for their stay."
          : "These contacts are optional for a grooming request.",
    },
    {
      id: "records",
      label: "Care",
      title: "Have their records handy?",
      hint: "You can attach a vaccination record now or arrange delivery with the team.",
    },
    {
      id: "preferences",
      label: "Review",
      title: "Stay in touch, your way.",
      hint: "Choose what you’d like to hear from us. Promotions are always optional.",
    },
    {
      id: "review",
      label: "Review",
      title: "One last look.",
      hint: "Check the details before sending your request to our team.",
    },
  ];
  const index = Math.max(
      0,
      steps.findIndex((s) => s.id === step),
    ),
    current = steps[index],
    pet = pets.find((p) => `pet-${p.id}` === step);
  useEffect(() => {
    if (!navigated.current) return;
    heading.current?.focus({ preventScroll: true });
    form.current?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
      block: "start",
    });
  }, [step]);
  const update = (name: string, value: string) =>
    setValues((v) => ({ ...v, [name]: value }));
  function go(id: string) {
    setDirection(
      steps.findIndex((s) => s.id === id) >= 0 &&
        steps.findIndex((s) => s.id === id) < index
        ? "back"
        : "forward",
    );
    setError("");
    navigated.current = true;
    setStep(id);
  }
  function updatePet(id: number, changes: Partial<Pet>) {
    setPets((old) => old.map((p) => (p.id === id ? { ...p, ...changes } : p)));
    if (changes.species === "cat") update("accommodation", "standard");
  }
  function validStep() {
    if (!form.current?.reportValidity()) return false;
    if (step === "dates" && kind === "stay") {
      if (values.departure < values.arrival) {
        setError("Departure must be on or after arrival.");
        return false;
      }
      if (
        !allowedWindows(values.arrival).includes(values.arrivalWindow) ||
        !allowedWindows(values.departure).includes(values.departureWindow)
      ) {
        setError(
          "Pick a date and window permitted by the published holiday policy.",
        );
        return false;
      }
    }
    return true;
  }
  const input = (
    name: string,
    label: string,
    type = "text",
    required = true,
    max = 200,
  ) => (
    <label>
      {label}
      <input
        name={name}
        type={type}
        value={values[name] || ""}
        onChange={(e) => update(name, e.target.value)}
        required={required}
        maxLength={max}
        minLength={name === "phone" ? 7 : undefined}
        autoComplete={
          name === "name"
            ? "name"
            : name === "email"
              ? "email"
              : name === "phone"
                ? "tel"
                : "off"
        }
      />
    </label>
  );
  const choices = (
    name: string,
    selected: string,
    options: [string, string, string][],
    onChange: (v: string) => void,
  ) => (
    <div className="wizard-choices" role="group" aria-label={name}>
      {options.map(([value, title, copy]) => (
        <label
          className={`wizard-choice ${selected === value ? "selected" : ""}`}
          key={value}
        >
          <input
            type="radio"
            name={name}
            value={value}
            checked={selected === value}
            onChange={() => onChange(value)}
          />
          <span>
            <strong>{title}</strong>
            <small>{copy}</small>
          </span>
          <span className="choice-tick" aria-hidden="true">
            {selected === value && <Check size={16} />}
          </span>
        </label>
      ))}
    </div>
  );
  const dateInput = (name: string, label: string) => (
    <label>
      {label}
      <input
        type="date"
        name={name}
        required
        min={
          name === "departure"
            ? values.arrival || easternToday()
            : easternToday()
        }
        value={values[name]}
        onChange={(e) => {
          const date = e.target.value;
          setValues((v) => ({
            ...v,
            [name]: date,
            [name + "Window"]: allowedWindows(date).includes(v[name + "Window"])
              ? v[name + "Window"]
              : allowedWindows(date)[0] || "",
          }));
        }}
      />
    </label>
  );
  function next() {
    if (validStep()) go(steps[index + 1].id);
  }
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (step !== "review") {
      next();
      return;
    }
    if (submitting.current) return;
    const body = new FormData(e.currentTarget);
    const id = key.current || crypto.randomUUID();
    key.current = id;
    const payload = {
      idempotencyKey: id,
      kind,
      ...values,
      ...(kind === "stay"
        ? { accommodation: hasCats ? "standard" : values.accommodation }
        : {}),
      ...(kind === "stay" && (!hasDogs || !grooming)
        ? { service: "", size: "", coat: "" }
        : {}),
      pets: pets.map(({ name, species, breed, age, care, needsCare }) => ({
        name,
        species,
        breed,
        age,
        care: needsCare ? care : "",
      })),
      pool: hasDogs && pool,
      grooming: hasDogs && grooming,
      policy,
      operationalEmail,
      marketingEmail,
      marketingSms,
      website: String(body.get("website") || ""),
    };
    // Grooming has a preferred date, not stay arrival/departure windows.
    const normalized =
      kind === "grooming"
        ? Object.fromEntries(
            Object.entries(payload).filter(
              ([k]) =>
                ![
                  "departure",
                  "arrivalWindow",
                  "departureWindow",
                  "accommodation",
                ].includes(k),
            ),
          )
        : payload;
    const parsed = requestSchema.safeParse(normalized);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const field = String(issue.path[0]);
      const target =
        field === "pets"
          ? `pet-${pets[Number(issue.path[1]) || 0]?.id}`
          : ["name", "email", "phone", "customerType"].includes(field)
            ? "you"
            : [
                  "arrival",
                  "departure",
                  "arrivalWindow",
                  "departureWindow",
                ].includes(field)
              ? "dates"
              : field === "accommodation"
                ? "visit"
                : ["service", "size", "coat"].includes(field)
                  ? field === "service"
                    ? "visit"
                    : "groom-details"
                  : ["emergencyName", "emergencyPhone", "vet"].includes(field)
                    ? "contacts"
                    : "review";
      go(target);
      setError(issue.message);
      return;
    }
    const data = new FormData();
    data.set("payload", JSON.stringify(parsed.data));
    data.set(
      "cf-turnstile-response",
      String(body.get("cf-turnstile-response") || ""),
    );
    if (uploadNow && file) data.set("document", file);
    submitting.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/requests", {
        method: "POST",
        body: data,
      });
      const result = await response.json();
      if (!response.ok) {
        if (response.status === 409) key.current = "";
        throw new Error(result.error || "Unable to submit. Please try again.");
      }
      setReceipt(result.receipt);
    } catch (e) {
      setCaptchaReset((v) => v + 1);
      setError(
        e instanceof Error ? e.message : "Unable to submit. Please try again.",
      );
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }
  if (receipt)
    return (
      <div className="wizard-card wizard-success" role="status">
        <span className="wizard-icon">
          <Check />
        </span>
        <h2>Request received.</h2>
        <p>
          Thanks, {values.name.split(" ")[0]}. Our team will review your request
          and contact you.
        </p>
        <p>
          <strong>Requested — not confirmed.</strong>
          <br />
          This is not a confirmed reservation or appointment.
        </p>
        <p className="wizard-reference">Reference: {receipt}</p>
      </div>
    );
  return (
    <form
      ref={form}
      className="request-wizard"
      onSubmit={submit}
      aria-label={
        kind === "stay" ? "Stay request wizard" : "Grooming request wizard"
      }
    >
      <div className="wizard-progress">
        <div>
          <span>
            Step {index + 1} of {steps.length}
          </span>
          <span>{current.label}</span>
        </div>
        <progress
          aria-label="Request progress"
          value={index + 1}
          max={steps.length}
        />
      </div>
      <div className={`wizard-card ${direction}`} key={step}>
        <div className="wizard-step-icon" aria-hidden="true">
          {current.label === "Pets" ? (
            <PawPrint />
          ) : current.label === "Visit" ? (
            <CalendarDays />
          ) : current.label === "Care" ? (
            <Heart />
          ) : (
            <ShieldCheck />
          )}
        </div>
        <h2 ref={heading} tabIndex={-1}>
          {current.title}
        </h2>
        <p className="wizard-hint">{current.hint}</p>
        {step === "you" && (
          <>
            <div className="fields">
              {input("name", "Full name")}
              {input("email", "Email", "email", true, 254)}
              {input("phone", "Phone", "tel", true, 30)}
            </div>
            {choices(
              "customerType",
              values.customerType,
              [
                ["new", "Our first visit", "Nice to meet you!"],
                ["returning", "We’ve visited before", "Welcome back."],
              ],
              (v) => update("customerType", v),
            )}
            {values.customerType === "returning" && (
              <p className="wizard-tip">
                Please share your current details so the team can match your
                request to the right household.
              </p>
            )}
          </>
        )}
        {pet && (
          <>
            <div className="fields">
              <label>
                Pet name
                <input
                  name={`petName${pet.id}`}
                  value={pet.name}
                  required
                  maxLength={200}
                  onChange={(e) => updatePet(pet.id, { name: e.target.value })}
                />
              </label>
              <label>
                Species
                <select
                  name={`species${pet.id}`}
                  value={pet.species}
                  onChange={(e) =>
                    updatePet(pet.id, {
                      species: e.target.value as "dog" | "cat",
                    })
                  }
                >
                  <option value="dog">Dog</option>
                  {kind === "stay" && <option value="cat">Cat</option>}
                </select>
              </label>
              <label>
                Breed or mix (or unknown)
                <input
                  name={`breed${pet.id}`}
                  value={pet.breed}
                  required
                  maxLength={200}
                  onChange={(e) => updatePet(pet.id, { breed: e.target.value })}
                />
              </label>
              <label>
                Age (approximate is fine)
                <input
                  name={`age${pet.id}`}
                  value={pet.age}
                  required
                  maxLength={200}
                  onChange={(e) => updatePet(pet.id, { age: e.target.value })}
                />
              </label>
            </div>
            <label className="check wizard-check">
              <input
                type="checkbox"
                checked={pet.needsCare}
                onChange={(e) =>
                  updatePet(pet.id, { needsCare: e.target.checked })
                }
              />
              Share medications, care needs, or temperament
            </label>
            {pet.needsCare && (
              <label className="wizard-reveal">
                Care instructions
                <textarea
                  name={`care${pet.id}`}
                  value={pet.care}
                  maxLength={3000}
                  onChange={(e) => updatePet(pet.id, { care: e.target.value })}
                />
              </label>
            )}
            <div className="wizard-pet-actions">
              {index === pets.length && pets.length < 6 && (
                <button
                  className="button secondary"
                  type="button"
                  onClick={() => {
                    if (!validStep()) return;
                    const id = Math.max(...pets.map((p) => p.id)) + 1;
                    setPets((old) => [...old, newPet(id)]);
                    go(`pet-${id}`);
                  }}
                >
                  Add another pet
                </button>
              )}
              {pets.length > 1 && (
                <button
                  type="button"
                  className="wizard-text-button"
                  onClick={() => {
                    const previous = pets.find((p) => p.id !== pet.id)!;
                    setPets((old) => old.filter((p) => p.id !== pet.id));
                    go(`pet-${previous.id}`);
                  }}
                >
                  Remove pet {pets.indexOf(pet) + 1}
                </button>
              )}
            </div>
          </>
        )}
        {step === "visit" &&
          (kind === "stay" ? (
            <>
              {choices(
                "accommodation",
                hasCats ? "standard" : values.accommodation,
                hasCats
                  ? [
                      [
                        "standard",
                        "Standard boarding",
                        "Dog and separate cat accommodations.",
                      ],
                    ]
                  : [
                      [
                        "standard",
                        "Standard boarding",
                        "Familiar comforts with exercise-yard play.",
                      ],
                      [
                        "suite",
                        "Private dog suite",
                        "A furnished room in our separate suite building.",
                      ],
                    ],
                (v) => update("accommodation", v),
              )}
              {hasCats && (
                <p className="wizard-tip">
                  Private suites are for dogs. Your request includes a cat, so
                  standard boarding is selected. Call us to discuss mixed
                  accommodation needs.
                </p>
              )}
              <p className="wizard-tip">
                {!hasCats && values.accommodation === "suite"
                  ? "The published suite policy asks for records two weeks ahead. Please confirm the deposit terms with the team."
                  : "The published boarding policy asks for vaccination records one week ahead."}{" "}
                <a href="/policies" target="_blank" rel="noreferrer">
                  Read policies
                </a>
              </p>
            </>
          ) : (
            choices(
              "service",
              values.service,
              [
                ["Full groom", "Full groom", "A haircut and tidy-up."],
                [
                  "Bath and blow dry",
                  "Bath & blow dry",
                  "A freshen-up for their coat.",
                ],
                [
                  "Nail care",
                  "Nail care",
                  "A request for nail trimming or grinding.",
                ],
                [
                  "Other — discuss with groomer",
                  "Something else",
                  "Talk through their needs with the groomer.",
                ],
              ],
              (v) => update("service", v),
            )
          ))}
        {step === "dates" && (
          <>
            <div className="fields">
              {dateInput(
                "arrival",
                kind === "stay" ? "Arrival date" : "Preferred date",
              )}
              {kind === "stay" && dateInput("departure", "Departure date")}
              {kind === "stay" &&
                ["arrival", "departure"].map((k) => (
                  <label key={k}>
                    {k === "arrival" ? "Arrival" : "Departure"} window (Eastern)
                    <select
                      name={k + "Window"}
                      value={values[k + "Window"]}
                      required
                      onChange={(e) => update(k + "Window", e.target.value)}
                    >
                      <option value="">Select a window</option>
                      {(values[k]
                        ? allowedWindows(values[k])
                        : ["morning", "evening"]
                      ).map((w) => (
                        <option key={w} value={w}>
                          {w === "morning" ? "9–10 AM" : "7–8 PM"}
                        </option>
                      ))}
                    </select>
                    {values[k] && !allowedWindows(values[k]).length && (
                      <small className="wizard-date-error">
                        No pickups or drop-offs on this holiday. Please choose
                        another date.
                      </small>
                    )}
                  </label>
                ))}
            </div>
            <p className="wizard-tip">
              {kind === "stay"
                ? "These are requested windows, not available slots. Published holiday restrictions apply; staff will confirm the details."
                : "This is an appointment request. Boarding pickup windows do not apply to grooming."}
            </p>
          </>
        )}
        {step === "extras" && (
          <>
            <label className="wizard-toggle">
              <input
                name="pool"
                type="checkbox"
                checked={pool}
                onChange={(e) => setPool(e.target.checked)}
              />
              <span>
                <strong>A little pool time</strong>
                <small>Request a swimming session during their visit.</small>
              </span>
            </label>
            <label className="wizard-toggle">
              <input
                name="grooming"
                type="checkbox"
                checked={grooming}
                onChange={(e) => setGrooming(e.target.checked)}
              />
              <span>
                <strong>A fresh groom</strong>
                <small>We’ll ask a little about their coat next.</small>
              </span>
            </label>
            {grooming && (
              <label className="wizard-reveal">
                Requested grooming service
                <select
                  name="service"
                  value={values.service}
                  onChange={(e) => update("service", e.target.value)}
                >
                  {[
                    "Full groom",
                    "Bath and blow dry",
                    "Nail care",
                    "Other — discuss with groomer",
                  ].map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
            )}
            <p className="wizard-tip">
              Happy with just a stay? Continue without selecting an extra.
            </p>
          </>
        )}
        {step === "groom-details" && (
          <>
            {input("size", "Pet size(s)", "text", true, 100)}
            <label>
              {values.service === "Nail care"
                ? "Coat information, handling needs, and alternate dates"
                : "Coat condition, preferred haircut, and alternate dates"}
              <textarea
                name="coat"
                value={values.coat}
                required
                maxLength={1000}
                onChange={(e) => update("coat", e.target.value)}
              />
            </label>
            {pets.length > 1 && (
              <p className="wizard-tip">
                Please name each dog when sharing sizes and grooming
                preferences.
              </p>
            )}
          </>
        )}
        {step === "contacts" && (
          <div className="fields">
            {input(
              "emergencyName",
              "Emergency contact",
              "text",
              kind === "stay",
            )}
            {input(
              "emergencyPhone",
              "Emergency phone",
              "tel",
              kind === "stay",
              30,
            )}
            <div className="full">
              {input(
                "vet",
                "Veterinarian name and phone",
                "text",
                kind === "stay",
                500,
              )}
            </div>
          </div>
        )}
        {step === "records" && (
          <>
            {choices(
              "recordChoice",
              uploadNow ? "now" : "later",
              [
                [
                  "later",
                  "I’ll arrange delivery later",
                  "Continue without a file.",
                ],
                [
                  "now",
                  "Attach a record now",
                  "PDF preferred · up to 5 MB.",
                ],
              ],
              (v) => setUploadNow(v === "now"),
            )}
            <p>Please send vaccination records as a PDF. Ask your vet to email
              the PDF to you, then forward it to us. Photos do not work well.</p>
            {uploadNow && (
              <div className="wizard-upload wizard-reveal">
                <label>
                  Vaccination record (optional)
                  <input
                    type="file"
                    name="document"
                    accept="application/pdf,image/jpeg,image/png"
                    onChange={(e) => {
                      const selected = e.target.files?.[0];
                      if (!selected) return;
                      if (
                        selected.size > 5 * 1024 * 1024 ||
                        ![
                          "application/pdf",
                          "image/jpeg",
                          "image/png",
                        ].includes(selected.type)
                      ) {
                        setError("Choose a PDF, JPEG, or PNG up to 5 MB.");
                        e.target.value = "";
                        return;
                      }
                      setError("");
                      setFile(selected);
                    }}
                  />
                </label>
                {file && (
                  <p>
                    {file.name}{" "}
                    <button
                      type="button"
                      className="wizard-text-button"
                      onClick={() => {
                        setFile(null);
                        const el =
                          form.current?.querySelector<HTMLInputElement>(
                            "[name=document]",
                          );
                        if (el) el.value = "";
                      }}
                    >
                      Remove file
                    </button>
                  </p>
                )}
                <small>Private staff access after a clean security scan.</small>
              </div>
            )}
            <p className="wizard-tip">
              {kind === "stay"
                ? hasCats || values.accommodation === "standard"
                  ? "Standard boarding: records one week before arrival."
                  : "Private suites: records two weeks before arrival."
                : "The team will confirm which records are needed for your grooming visit."}{" "}
              Published deadlines await owner confirmation.
            </p>
          </>
        )}
        {step === "preferences" && (
          <>
            <label className="wizard-toggle">
              <input
                name="operationalEmail"
                type="checkbox"
                checked={operationalEmail}
                onChange={(e) => setOperationalEmail(e.target.checked)}
              />
              <span>
                <strong>Request-related email</strong>
                <small>Updates about this visit and required records.</small>
              </span>
            </label>
            <label className="wizard-toggle">
              <input
                name="marketingEmail"
                type="checkbox"
                checked={marketingEmail}
                onChange={(e) => setMarketingEmail(e.target.checked)}
              />
              <span>
                <strong>Promotional email (optional)</strong>
                <small>
                  News and offers from Country Pet Hideaway. Contact us to
                  withdraw at any time.
                </small>
              </span>
            </label>
            <label className="wizard-toggle">
              <input
                name="marketingSms"
                type="checkbox"
                checked={marketingSms}
                onChange={(e) => setMarketingSms(e.target.checked)}
              />
              <span>
                <strong>Interest in promotional texts (optional)</strong>
                <small>
                  Records interest only. Live SMS enrollment requires an
                  approved disclosure after setup.
                </small>
              </span>
            </label>
            <p className="wizard-tip">
              Promotional choices never affect your request. No automated
              messages are sent by this local build.
            </p>
          </>
        )}
        {step === "review" && (
          <>
            <div className="wizard-summary">
              <div>
                <span>Your details</span>
                <button type="button" onClick={() => go("you")}>
                  Edit contact details
                </button>
                <strong>{values.name}</strong>
                <p>
                  {values.email} · {values.phone}
                </p>
              </div>
              <div>
                <span>Your companions</span>
                {pets.map((p) => (
                  <p key={p.id}>
                    <strong>{p.name}</strong> · {p.species}, {p.breed}, {p.age}{" "}
                    <button type="button" onClick={() => go(`pet-${p.id}`)}>
                      Edit {p.name}
                    </button>
                    {p.needsCare && p.care && <small>{p.care}</small>}
                  </p>
                ))}
              </div>
              <div>
                <span>Your visit</span>
                <button type="button" onClick={() => go("visit")}>
                  Edit service
                </button>
                <strong>
                  {kind === "stay"
                    ? hasCats || values.accommodation === "standard"
                      ? "Standard boarding"
                      : "Private dog suite"
                    : values.service}
                </strong>
                <p>
                  {values.arrival}
                  {kind === "stay"
                    ? ` (${values.arrivalWindow === "morning" ? "9–10 AM" : "7–8 PM"}) to ${values.departure} (${values.departureWindow === "morning" ? "9–10 AM" : "7–8 PM"}) · Eastern`
                    : ""}{" "}
                  <button type="button" onClick={() => go("dates")}>
                    Edit dates
                  </button>
                </p>
                {kind === "stay" && hasDogs && (
                  <p>
                    Extras:{" "}
                    {[pool ? "Pool time" : "", grooming ? values.service : ""]
                      .filter(Boolean)
                      .join(", ") || "None requested"}{" "}
                    <button type="button" onClick={() => go("extras")}>
                      Edit extras
                    </button>
                  </p>
                )}
                {(kind === "grooming" || (hasDogs && grooming)) && (
                  <p>
                    {values.size} · {values.coat}{" "}
                    <button type="button" onClick={() => go("groom-details")}>
                      Edit grooming details
                    </button>
                  </p>
                )}
              </div>
              <div>
                <span>Care & records</span>
                <button type="button" onClick={() => go("contacts")}>
                  Edit care contacts
                </button>
                <p>
                  {values.emergencyName || "No emergency contact supplied"}{" "}
                  {values.emergencyPhone}
                  <br />
                  {values.vet || "No veterinarian supplied"}
                </p>
                <p>
                  {uploadNow && file
                    ? file.name
                    : "Record delivery to be arranged"}{" "}
                  <button type="button" onClick={() => go("records")}>
                    Edit records
                  </button>
                </p>
              </div>
              <div>
                <span>Communication</span>
                <button type="button" onClick={() => go("preferences")}>
                  Edit preferences
                </button>
                <p>
                  Request email: {operationalEmail ? "Yes" : "No"} · Promotional
                  email: {marketingEmail ? "Yes" : "No"} · SMS interest:{" "}
                  {marketingSms ? "Yes" : "No"}
                </p>
              </div>
            </div>
            <label className="check wizard-check">
              <input
                type="checkbox"
                name="policy"
                required
                checked={policy}
                onChange={(e) => setPolicy(e.target.checked)}
              />
              <span>
                I acknowledge the{" "}
                <a href="/policies" target="_blank" rel="noreferrer">
                  published policies
                </a>{" "}
                and{" "}
                <a href="/privacy" target="_blank" rel="noreferrer">
                  privacy draft
                </a>
                . This is a request, subject to staff approval and clarification
                of unresolved terms.
              </span>
            </label>
            <Captcha siteKey={siteKey} resetKey={captchaReset} />
            <p className="wizard-tip">
              Requested — not confirmed. No payment is collected. During
              development, use test information only.
            </p>
          </>
        )}
        <div hidden aria-hidden="true">
          <label>
            Website
            <input name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="wizard-controls">
          <button
            type="button"
            className="wizard-back"
            disabled={busy || index === 0}
            onClick={() => go(steps[index - 1].id)}
          >
            Back
          </button>
          <button className="button" type="submit" disabled={busy}>
            {busy
              ? "Sending your request…"
              : step === "review"
                ? kind === "stay"
                  ? "Submit Stay Request"
                  : "Submit Grooming Request"
                : "Continue"}
          </button>
        </div>
      </div>
      <p className="wizard-bottom-note">
        Your answers stay here while you go back and forth.{" "}
        <a href="tel:6107752876">Prefer to call?</a>
      </p>
    </form>
  );
}
