// Draft-only planning data. No transport, audience enrollment, or send function exists.
export const campaigns = [
  {
    name: "Inquiry follow-up",
    purpose: "operational",
    body: "Hello {{first_name}}, we received your request. Our team will review the details and contact you. Your visit is not confirmed yet.",
  },
  {
    name: "Arrival / appointment reminder",
    purpose: "operational",
    body: "Hello {{first_name}}, a reminder about your staff-confirmed visit on {{confirmed_date}} at {{confirmed_time}}. Please contact us if your plans change.",
  },
  {
    name: "Missing vaccination records",
    purpose: "operational",
    body: "Hello {{first_name}}, we still need vaccination records for {{pet_name}}. Please contact the team about secure delivery and the deadline for your accommodation.",
  },
  {
    name: "Post-visit thank-you",
    purpose: "promotional",
    body: "Thank you for visiting Country Pet Hideaway. We welcome your honest feedback about your experience. {{owner_approved_review_link}}",
  },
  {
    name: "Grooming rebooking",
    purpose: "promotional",
    body: "Hello {{first_name}}, would you like to request another grooming visit for {{pet_name}}? Contact us to discuss a preferred date.",
  },
  {
    name: "Past-customer reactivation",
    purpose: "promotional",
    body: "Hello {{first_name}}, planning a trip or a grooming visit? We would be happy to hear from you and discuss a request for {{pet_name}}.",
  },
  {
    name: "Seasonal availability",
    purpose: "promotional",
    body: "Planning ahead for {{season}}? Contact Country Pet Hideaway to ask about availability. All requests require staff confirmation.",
  },
].map((c) => ({ ...c, status: "Draft" as const }));
export function eligibleForPromotion(input: {
  explicitConsent: boolean;
  optedOut: boolean;
  disclosureApproved: boolean;
}) {
  return input.explicitConsent && !input.optedOut && input.disclosureApproved;
}
export const ghlSetup = {
  status: "not_configured",
  sendingEnabled: false,
  fieldOwnership: {
    customers: "Supabase",
    pets: "Supabase",
    bookingRequests: "Supabase",
    stays: "Supabase",
    communication: "GHL",
    consent:
      "Append-only consent events; most restrictive opt-out wins in both systems",
  },
} as const;
