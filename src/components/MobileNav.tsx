"use client";
import Link from "next/link";
import { useRef } from "react";
import { nav } from "@/lib/content";
export default function MobileNav() {
  const ref = useRef<HTMLDetailsElement>(null);
  return (
    <details ref={ref} className="mobile-nav">
      <summary>Menu</summary>
      <nav aria-label="Mobile navigation">
        {[...nav, ["Policies & FAQ", "/policies"]].map(([name, url]) => (
          <Link
            key={url}
            href={url}
            onClick={() => {
              if (ref.current) ref.current.open = false;
            }}
          >
            {name}
          </Link>
        ))}
      </nav>
    </details>
  );
}
