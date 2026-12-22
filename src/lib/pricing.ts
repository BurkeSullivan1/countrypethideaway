type Rate = {
  category: string;
  label: string;
  amount: number | null;
  unit: string;
  starting: boolean;
  /** Shown as "+ $X": charged on top of another rate, not a total. */
  additional: boolean;
  note?: string;
  effectiveDate: string | null;
  approval: "pending";
  source: string;
};
type RateExtras = { additional?: boolean; note?: string };
const group = (
  category: string,
  source: string,
  rows: [string, number | null, string, boolean?, RateExtras?][],
  effectiveDate: string | null = null,
): Rate[] =>
  rows.map(([label, amount, unit, starting = false, extras = {}]) => ({
    category,
    label,
    amount,
    unit,
    starting,
    additional: extras.additional ?? false,
    note: extras.note,
    effectiveDate,
    approval: "pending",
    source,
  }));
export const rates: Rate[] = [
  ...group(
    "Boarding",
    "Pet-Boarding/index.html",
    [
      ["One dog", 43, "day"],
      [
        "Second dog, sharing",
        35,
        "day",
        false,
        {
          additional: true,
          note: "Added to the first dog’s $43. Two dogs = $78 / day.",
        },
      ],
      ["One cat", 25, "day"],
      [
        "Second cat, sharing",
        20,
        "day",
        false,
        {
          additional: true,
          note: "Added to the first cat’s $25. Two cats = $45 / day.",
        },
      ],
      ["Private dog condo — one dog", 68, "day"],
      ["Each additional condo bunkmate", 48, "day"],
    ],
    "2026-03-01",
  ),
  ...group("Pool", "Dog-Pool/index.html", [
    ["Swimming session", 25, "session"],
  ]),
  ...group("Grooming", "Pet-Grooming/index.html", [
    ["Small dog", 55, "groom", true],
    ["Medium dog", 70, "groom", true],
    ["Large dog", 80, "groom", true],
    ["Medium / large poodle", 100, "groom", true],
    ["Nail grinding with bath or groom", 10, "add-on"],
    ["Anal gland expression with bath", 5, "add-on"],
  ]),
  ...group("Towel dry", "Pet-Grooming/index.html", [
    ["Small dog", 35, "service", true],
    ["Medium / large dog", 40, "service", true],
  ]),
  ...group("Blow dry", "Pet-Grooming/index.html", [
    ["Small dog, short hair", 45, "service", true],
    ["Small dog, long hair", 50, "service", true],
    ["Large dog, short hair", 55, "service", true],
    ["Large dog, medium hair", 60, "service", true],
    ["Large dog, long hair", 75, "service", true],
    ["Furminating / deshedding with blow dry", 10, "add-on"],
  ]),
  ...group("Other services", "Pet-Grooming/index.html", [
    ["Nail trim", 15, "service"],
    ["Nail grind / Dremel", 20, "service"],
    ["Teeth brushing", 10, "service"],
    ["Anal gland expression", 20, "service"],
  ]),
  ...group("Ask the team", "Pet-Boarding/index.html", [
    ["Medication administration", null, "charge"],
    ["Extra playtime", null, "charge"],
    ["Cuddle time", null, "charge"],
    ["Cancellation fee", null, "fee"],
  ]),
];
