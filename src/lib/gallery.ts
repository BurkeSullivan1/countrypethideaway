// Gallery photos, grouped into sections. Paths are relative to public/images/.
// Alt text describes only what is visible; never name a person or pet here.
export type GalleryPhoto = {
  src: string;
  alt: string;
  caption: string;
  /** CSS object-position for the fixed-height crop. */
  focus?: string;
};

export type GallerySection = {
  id: string;
  title: string;
  photos: GalleryPhoto[];
};

export const gallery: GallerySection[] = [
  {
    id: "dogs",
    title: "Dogs",
    photos: [
      {
        src: "1000024767.jpg",
        alt: "A caregiver kneeling on the grass with two Bernese Mountain Dogs in green party headbands",
        caption: "Fresh air and friendly faces",
      },
      {
        src: "Gallery/Dogs/dog-with-frisbee.jpg",
        alt: "A black-and-white dog standing on gravel with a teal flying disc in its mouth",
        caption: "Ready for another throw",
        focus: "center 40%",
      },
      {
        src: "Gallery/Dogs/two-hounds-sharing-a-bed.jpg",
        alt: "A brindle hound and a white hound curled up together on a large dog bed",
        caption: "Bedtime for two",
      },
      {
        src: "Gallery/Dogs/golden-retriever-running.jpg",
        alt: "A golden dog running across the gravel exercise yard",
        caption: "Full speed in the yard",
      },
      {
        src: "Gallery/lilpuppies.jpeg",
        alt: "Two small dogs resting on a dog-print blanket and a spotted pillow",
        caption: "Little dogs, cozy comforts",
      },
      {
        src: "Gallery/Dogs/two-small-dogs-in-suite.jpg",
        alt: "Two small dogs in a private suite with a raised bed, a dog-print wall border, and a television",
        caption: "Settling into a private suite",
        focus: "center 72%",
      },
      {
        src: "Gallery/Dogs/poodle-on-kennel-cot.jpg",
        alt: "A curly gray dog standing on a raised cot with an orange toy, with other dogs in the runs behind",
        caption: "Toy picked out, cot claimed",
        focus: "center 60%",
      },
      {
        src: "Gallery/Dogs/two-curly-dogs-sharing-a-room.jpg",
        alt: "Two curly-coated dogs looking up at the camera beside a raised bed",
        caption: "Two friends, one room",
        focus: "center 55%",
      },
      {
        src: "Gallery/Cph_chirstmas.jpeg",
        alt: "Three curly-coated dogs in holiday hats sitting in front of a festive backdrop",
        caption: "Dressed up for the holidays",
      },
      {
        src: "1000024770.jpg",
        alt: "A caregiver kneeling indoors with an arm around a golden retriever",
        caption: "Time together at the Hideaway",
        focus: "center 55%",
      },
    ],
  },
  {
    id: "cats",
    title: "Cats",
    photos: [
      {
        src: "Boarding/Cat/cat1.png",
        alt: "A gray tabby kitten on a carpeted cat tree platform",
        caption: "Exploring the kitty accommodations",
        focus: "center 30%",
      },
      {
        src: "Gallery/Cats/gray-cat-in-cat-tree.jpg",
        alt: "A gray-and-white cat peeking out of a cat tree hideaway",
        caption: "A cozy spot to watch the room",
        focus: "center 52%",
      },
    ],
  },
  {
    id: "grooming",
    title: "Grooming",
    photos: [
      {
        src: "1000007654.jpg",
        alt: "Two groomers blow-drying a large white dog on a grooming table",
        caption: "A little grooming TLC",
      },
      {
        src: "Gallery/Grooming/fresh-groom-blue-bandana.jpg",
        alt: "A small freshly groomed dog in a blue bone-print bandana on the grooming table, with a smiling person beside it",
        caption: "Fresh cut, new bandana",
        focus: "center 45%",
      },
    ],
  },
  {
    id: "property",
    title: "The Property",
    photos: [
      {
        src: "Gallery/Property/road-sign-full-service-kennel.jpg",
        alt: "The Country Pet Hideaway sign framed by flowers, with the phone number and daily hours",
        caption: "Welcome to the Hideaway",
      },
      {
        src: "Gallery/Property/kennel-building-grooming-shop.jpg",
        alt: "The kennel building with outdoor runs, American flags, and the grooming shop entrance",
        caption: "The kennel and grooming shop",
      },
      {
        src: "Gallery/Property/grounds-from-the-deck.jpg",
        alt: "Landscaped gardens, paths, and shaded play yards seen from a wooden deck",
        caption: "The grounds from the deck",
      },
      {
        src: "Gallery/Property/shaded-play-yard.jpg",
        alt: "A fenced play yard under a shade sail beside a small building with flags",
        caption: "Shade for summer play",
      },
      {
        src: "Gallery/Property/gravel-drive-and-gardens.jpg",
        alt: "A gravel drive curving past rock gardens and shrubs, with a black dog walking in the distance",
        caption: "Room to roam",
      },
      {
        src: "Gallery/Property/private-suite-room.jpg",
        alt: "An empty private suite with a raised bed, a wall-mounted television, and a leopard picture",
        caption: "A private suite, ready for a guest",
        focus: "center 60%",
      },
      {
        src: "Suites/Suites14.jpg",
        alt: "The private suites building and landscaped lawn",
        caption: "The private suites building",
      },
      {
        src: "Pool/Pool1.jpg",
        alt: "The indoor dog swimming pool with access steps",
        caption: "The indoor dog swimming pool",
      },
      {
        src: "Gallery/Kennel/k1.jpg",
        alt: "A kennel building with fenced runs beyond a grassy lawn",
        caption: "The kennel grounds",
      },
      {
        src: "1000007314.png",
        alt: "Four people, one in a police uniform, and a dog standing beside the Country Pet Hideaway sign",
        caption: "A visit at the Hideaway sign",
      },
    ],
  },
];
