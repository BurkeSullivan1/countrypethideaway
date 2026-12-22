// Canonical site origin. Set NEXT_PUBLIC_SITE_URL when the custom domain goes live.
export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://countrypethideaway.vercel.app"
).replace(/\/+$/, "");
export const business = {
  name: "Country Pet Hideaway",
  phone: "610-775-2876",
  tel: "tel:+16107752876",
  email: "RamminRetrievers@comcast.net",
  address: "748 Vinemont Rd, Reinholds, PA 17569",
  street: "748 Vinemont Rd",
  city: "Reinholds",
  region: "PA",
  postalCode: "17569",
  facebook: "https://www.facebook.com/countrypethideaway/",
  directions:
    "https://www.google.com/maps/dir/?api=1&destination=748+Vinemont+Rd,+Reinholds,+PA+17569",
  mapEmbed:
    "https://www.google.com/maps?q=748+Vinemont+Rd,+Reinholds,+PA+17569&output=embed",
};
export const services = [
  {
    slug: "boarding",
    title: "Room to play. Space to rest.",
    label: "Dog & cat boarding",
    image: "Boarding/Dog/dog18.jpg",
    alt: "Three dogs spending time in the outdoor exercise yard",
    cardImage: "1000024767.jpg",
    cardAlt: "Two dogs enjoying time outdoors with a caregiver",
    intro:
      "A countryside stay with familiar comforts, daily exercise, and room for your pet to settle in.",
    details: [
      "Heated and air-conditioned dog accommodations, with exercise-yard play several times daily included in boarding.",
      "Cats have their own room with a sunny picture window, scratching posts, and beds. Litter and dishes are provided.",
      "Bring your pet’s usual food and label any toys, bedding, and blankets. Share feeding directions and medication needs with our team. Medication administration carries an additional charge.",
    ],
    price: "From $43 / day for dogs · $25 / day for cats",
    note: "Please send vaccination records at least one week before arrival. Earlier is better.",
  },
  {
    slug: "suites",
    title: "A little home away from home.",
    label: "Private dog suites",
    image: "Suites/Suites15.jpg",
    alt: "A dog relaxing on a chair with a patterned blanket",
    cardImage: "Suites/Suites14.jpg",
    cardAlt: "Private suite building and landscaped lawn",
    intro:
      "A quieter retreat in a separate building, with furnished rooms and space to make themselves at home.",
    details: [
      "Private 8 × 8 foot rooms with beds and a television.",
      "Radiant heat in the tile floors and air conditioning help keep rooms comfortable.",
      "Suite guests also enjoy the play yards several times a day. Ask the team about sharing arrangements for dogs in the same household.",
    ],
    price: "$68 / day · $48 per additional bunkmate",
    note: "Please send vaccination records two weeks before arrival, and call us with any questions about the $150 deposit and cancellation terms before booking a suite.",
  },
  {
    slug: "grooming",
    title: "A fresh look. A happy companion.",
    label: "Grooming & bathing",
    image: "1000007654.jpg",
    alt: "Two groomers blow-drying a large white dog",
    cardImage: "Grooming/Grooming13.jpg",
    cardAlt: "A groomer caring for a black poodle",
    intro:
      "Grooming for dogs and cats, by appointment. From a tidy-up to a full groom, tell us what your pet needs.",
    details: [
      "Grooming with Mak Knecht, with pricing based on size, coat condition, and haircut.",
      "We hand blow-dry and do not use heated cage dryers. Long-haired dogs must be blow-dried.",
      "Bathing, nail care, teeth brushing, and deshedding options are available.",
    ],
    price: "Grooms from $55",
    note: "Drop-off and pickup windows for boarding are not grooming appointment hours.",
  },
  {
    slug: "pool",
    title: "Make a splash in their stay.",
    label: "Dog swimming pool",
    image: "Pool/Pool9.jpg",
    alt: "The indoor swimming pool",
    cardImage: "Pool/Pool1.jpg",
    cardAlt: "Indoor dog swimming pool with access ramp",
    intro:
      "Our indoor endless pool offers swimming during your pet’s stay, as well as visits for owners seeking rehabilitation exercise for their pets.",
    details: [
      "Ask about an exercise session during your dog’s stay.",
      "Tell the team about your dog’s comfort around water and any relevant care needs.",
      "Call us to arrange a session. Discuss any injury-related needs with your veterinarian and our team beforehand.",
    ],
    price: "$25 / session",
    note: "Pool sessions are arranged by phone.",
  },
];
export const nav = [
  ["Boarding", "/boarding"],
  ["Private Suites", "/suites"],
  ["Grooming", "/grooming"],
  ["Dog Pool", "/pool"],
  ["Rates", "/rates"],
  ["About", "/about"],
  ["Gallery", "/gallery"],
  ["Contact", "/contact"],
];
