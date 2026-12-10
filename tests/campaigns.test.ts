import test from "node:test";
import assert from "node:assert/strict";
import {
  eligibleForPromotion,
  campaigns,
  ghlSetup,
} from "../src/lib/campaigns";
test("opt-outs and missing or unapproved consent suppress promotions", () => {
  assert.equal(
    eligibleForPromotion({
      explicitConsent: true,
      optedOut: true,
      disclosureApproved: true,
    }),
    false,
  );
  assert.equal(
    eligibleForPromotion({
      explicitConsent: false,
      optedOut: false,
      disclosureApproved: true,
    }),
    false,
  );
  assert.equal(
    eligibleForPromotion({
      explicitConsent: true,
      optedOut: false,
      disclosureApproved: false,
    }),
    false,
  );
  assert.equal(
    campaigns.every((c) => c.status === "Draft"),
    true,
  );
  assert.equal(ghlSetup.sendingEnabled, false);
});
