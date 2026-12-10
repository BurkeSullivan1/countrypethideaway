import { z } from "zod";
const text = z.string().trim().min(1).max(200);
const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((v) => {
    const d = new Date(v + "T12:00:00Z");
    return !isNaN(d.valueOf()) && d.toISOString().slice(0, 10) === v;
  }, "Enter a valid date");
export function easternToday() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
function easter(y: number) {
  const a = y % 19,
    b = Math.floor(y / 100),
    c = y % 100,
    d = Math.floor(b / 4),
    e = b % 4,
    f = Math.floor((b + 8) / 25),
    g = Math.floor((b - f + 1) / 3),
    h = (19 * a + b - d - g + 15) % 30,
    i = Math.floor(c / 4),
    k = c % 4,
    l = (32 + 2 * e + 2 * i - h - k) % 7,
    m = Math.floor((a + 11 * h + 22 * l) / 451),
    month = Math.floor((h + l - 7 * m + 114) / 31),
    day = ((h + l - 7 * m + 114) % 31) + 1;
  return `${y}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}
export function allowedWindows(value: string): string[] {
  const d = new Date(value + "T12:00:00Z");
  if (isNaN(d.valueOf())) return [];
  const y = d.getUTCFullYear(),
    m = d.getUTCMonth() + 1,
    day = d.getUTCDate(),
    week = d.getUTCDay();
  if (
    (m === 12 && day === 25) ||
    (m === 11 && week === 4 && day >= 22 && day <= 28) ||
    value === easter(y)
  )
    return [];
  if (
    (m === 1 && day === 1) ||
    (m === 7 && day === 4) ||
    (m === 5 && week === 1 && day >= 25) ||
    (m === 9 && week === 1 && day <= 7)
  )
    return ["evening"];
  if (m === 12 && (day === 24 || day === 31)) return ["morning"];
  return ["morning", "evening"];
}
export const requestSchema = z
  .object({
    idempotencyKey: z.uuid(),
    kind: z.enum(["stay", "grooming"]),
    name: text,
    email: z.email().max(254),
    phone: z.string().trim().min(7).max(30),
    customerType: z.enum(["new", "returning"]),
    pets: z
      .array(
        z.object({
          name: text,
          species: z.enum(["dog", "cat"]),
          breed: text,
          age: text,
          care: z.string().max(3000),
        }),
      )
      .min(1)
      .max(6),
    arrival: date,
    departure: date.optional(),
    arrivalWindow: z.enum(["morning", "evening"]).optional(),
    departureWindow: z.enum(["morning", "evening"]).optional(),
    accommodation: z.enum(["standard", "suite"]).optional(),
    pool: z.boolean(),
    grooming: z.boolean(),
    emergencyName: z.string().max(200),
    emergencyPhone: z.string().max(30),
    vet: z.string().max(500),
    service: z.string().max(200),
    size: z.string().max(100),
    coat: z.string().max(1000),
    policy: z.literal(true),
    operationalEmail: z.boolean(),
    marketingEmail: z.boolean(),
    marketingSms: z.boolean(),
    website: z.string().max(0),
  })
  .superRefine((v, c) => {
    const issue = (message: string, path: string) =>
      c.addIssue({ code: "custom", message, path: [path] });
    if (v.arrival < easternToday())
      issue("Choose today or a future date.", "arrival");
    if (v.kind === "stay") {
      if (!v.departure || v.departure < v.arrival)
        issue("Departure must be on or after arrival.", "departure");
      if (!v.accommodation) issue("Select an accommodation.", "accommodation");
      if (
        !v.arrivalWindow ||
        !allowedWindows(v.arrival).includes(v.arrivalWindow)
      )
        issue(
          "Arrival window is unavailable under published holiday rules.",
          "arrivalWindow",
        );
      if (
        !v.departureWindow ||
        !v.departure ||
        !allowedWindows(v.departure).includes(v.departureWindow)
      )
        issue(
          "Departure window is unavailable under published holiday rules.",
          "departureWindow",
        );
      if (!v.emergencyName || !v.emergencyPhone || !v.vet)
        issue(
          "Emergency contact and veterinarian details are required.",
          "emergencyName",
        );
      if (
        v.accommodation === "suite" &&
        v.pets.some((p) => p.species === "cat")
      )
        issue("Private suites are for dogs.", "accommodation");
    } else {
      if (!v.service || !v.size || !v.coat)
        issue("Service, size, and coat details are required.", "service");
      if (v.pets.some((p) => p.species === "cat"))
        issue("Contact the team about services for cats.", "pets");
    }
  });
export type Intake = z.infer<typeof requestSchema>;
