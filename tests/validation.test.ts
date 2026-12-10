import test from "node:test";
import assert from "node:assert/strict";
import { allowedWindows, requestSchema } from "../src/lib/validation";
const valid = {
  idempotencyKey: "e01f713c-3377-4aba-8f49-6d4bb342930a",
  kind: "stay",
  name: "Test Person",
  email: "test@example.com",
  phone: "5555555555",
  customerType: "new",
  pets: [
    {
      name: "Test dog",
      species: "dog",
      breed: "Mixed",
      age: "4 years",
      care: "",
    },
  ],
  arrival: "2030-06-10",
  departure: "2030-06-12",
  arrivalWindow: "morning",
  departureWindow: "evening",
  accommodation: "standard",
  pool: false,
  grooming: false,
  emergencyName: "Test contact",
  emergencyPhone: "5555555556",
  vet: "Test vet",
  service: "",
  size: "",
  coat: "",
  policy: true,
  operationalEmail: false,
  marketingEmail: false,
  marketingSms: false,
  website: "",
};
test("valid multi-pet requests preserve separate consent choices", () => {
  const value = requestSchema.parse({
    ...valid,
    pets: [
      ...valid.pets,
      { ...valid.pets[0], name: "Second pet", species: "cat" },
    ],
  });
  assert.equal(value.pets.length, 2);
  assert.equal(value.marketingSms, false);
});
test("invalid dates, reverse ranges, missing consent and suite cats are rejected", () => {
  for (const change of [
    { arrival: "2030-02-30" },
    { departure: "2030-06-09" },
    { policy: false },
    { pets: [] },
    { website: "spam" },
    { accommodation: "suite", pets: [{ ...valid.pets[0], species: "cat" }] },
  ])
    assert.equal(
      requestSchema.safeParse({ ...valid, ...change }).success,
      false,
    );
});
test("fixed and moving holidays restrict only pickup and departure windows", () => {
  for (const d of ["2030-12-25", "2030-11-28", "2030-04-21"])
    assert.deepEqual(allowedWindows(d), []);
  for (const d of ["2030-01-01", "2030-05-27", "2030-07-04", "2030-09-02"])
    assert.deepEqual(allowedWindows(d), ["evening"]);
  for (const d of ["2030-12-24", "2030-12-31"])
    assert.deepEqual(allowedWindows(d), ["morning"]);
  assert.equal(
    requestSchema.safeParse({
      ...valid,
      arrival: "2030-12-24",
      departure: "2030-12-26",
    }).success,
    true,
  );
  assert.equal(
    requestSchema.safeParse({
      ...valid,
      arrival: "2030-12-25",
      departure: "2030-12-26",
    }).success,
    false,
  );
});
test("grooming uses preferred dates without boarding time-window restrictions", () => {
  assert.equal(
    requestSchema.safeParse({
      ...valid,
      kind: "grooming",
      arrival: "2030-12-25",
      service: "Bath",
      size: "Small",
      coat: "Short",
    }).success,
    true,
  );
  assert.equal(
    requestSchema.safeParse({ ...valid, kind: "grooming" }).success,
    false,
  );
});
