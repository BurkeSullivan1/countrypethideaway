// Team photos live in public/images/Staff/. A card shows its photo only when
// that file exists; otherwise it shows initials on the brand red. To add a
// photo later, drop the file in with the name below (e.g. barbie.jpg) and,
// ideally, give it a descriptive `alt`.
export type TeamMember = {
  name: string;
  role: string;
  photo: string;
  alt?: string;
  /** CSS object-position for the square crop; keeps faces in frame. */
  focus?: string;
  /** Tenure is shown as "With us since …"; never converted to a count of years. */
  since?: string;
  bio?: string;
  cprCertified?: boolean;
  /** Further qualifications, each shown as a badge after the CPR badge. */
  qualifications?: string[];
};

export const owners: TeamMember[] = [
  {
    name: "Mindy Bohn",
    role: "Owner",
    photo: "mindy.jpg",
    alt: "Mindy Bohn with two black Labradors on a grassy lawn",
    focus: "5% center",
    bio: "Mindy has owned Country Pet Hideaway for 27 years and brings more than 40 years of kennel management and grooming experience. She is a certified veterinary technician with 30 years of dog training experience.",
    cprCertified: true,
  },
  {
    name: "Randy Bohn",
    role: "Owner",
    photo: "randy.jpg",
    alt: "Randy Bohn with two black Labradors on a golf cart",
    focus: "center 55%",
    bio: "Randy is a veteran of the 82nd Airborne and a retired dog trainer of 25 years. As co-owner, Randy cares for the property’s landscaping, including the ponds, and handles all maintenance, keeping everything updated and safe for the pets.",
  },
];

export const team: TeamMember[] = [
  {
    name: "Mak Knecht",
    role: "Groomer",
    photo: "mak-knecht-2026.jpg",
    alt: "Mak Knecht in a grooming apron with two spaniels on the grooming table",
    focus: "center top",
    bio: "Mak has been a groomer for more than 25 years.",
    cprCertified: true,
    qualifications: ["National Dog Grooming Association member"],
  },
  {
    name: "Dee",
    role: "Manager",
    photo: "dee.jpg",
    alt: "Dee kneeling beside a golden retriever",
    focus: "center 80%",
    since: "2010",
    bio: "Dee joined us as a kennel technician in 2010 and has been our manager since 2023.",
    cprCertified: true,
  },
  {
    name: "Barbie",
    role: "Facebook Page Manager",
    photo: "barbie.jpg",
    alt: "Barbie smiling beside a yellow Labrador",
    focus: "center 35%",
    since: "2022",
    bio: "Barbie joined us in 2022 as a kennel technician and now runs our Facebook page.",
    cprCertified: true,
  },
  {
    name: "Rosemary",
    role: "Kennel Technician & Assistant Groomer",
    photo: "rosemary.jpg",
    alt: "Rosemary with a black-and-white dog wearing a Santa hat",
    focus: "center 78%",
    since: "2024",
  },
  {
    name: "Izzy",
    role: "Kennel Technician",
    photo: "izzy-2026.jpg",
    alt: "Izzy smiling and holding a red blanket",
    focus: "center 30%",
    since: "2023",
  },
  {
    name: "Deana",
    role: "Kennel Technician",
    photo: "deana.jpg",
    alt: "Deana with two Bernese Mountain Dogs",
    focus: "center",
    since: "2024",
  },
  {
    name: "Alana",
    role: "Kennel Technician",
    photo: "alana.jpg",
    alt: "Alana with a small white dog on her lap",
    focus: "center 42%",
    since: "early 2026",
  },
];
