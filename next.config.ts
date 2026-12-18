import type { NextConfig } from "next";
const paths: Record<string, string> = {
  "index.html": "/",
  "Pet-Boarding": "/boarding",
  "Pet-Suites": "/suites",
  "Dog-Pool": "/pool",
  "Pet-Grooming": "/grooming",
  Staff: "/about",
  Contact: "/contact",
  Gallery: "/gallery",
};
// Former online request, staff, and privacy pages now point to the contact page.
const retired = [
  "/request-a-stay",
  "/request-grooming",
  "/dashboard",
  "/privacy",
];
export default {
  async redirects() {
    return [
      ...Object.entries(paths).map(([old, destination]) => ({
        source: old === "index.html" ? "/index.html" : `/${old}/index.html`,
        destination,
        permanent: true,
      })),
      ...retired.flatMap((path) => [
        { source: path, destination: "/contact", permanent: true },
        { source: `${path}/:rest*`, destination: "/contact", permanent: true },
      ]),
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
} satisfies NextConfig;
