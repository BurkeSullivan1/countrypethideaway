"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PawPrint } from "lucide-react";
import { useRef } from "react";
import { nav } from "@/lib/content";
export default function MobileNav() {
  const pathname = usePathname();
  const ref = useRef<HTMLDetailsElement>(null);
  return (
    <details ref={ref} className="mobile-nav">
      <summary>Menu</summary>
      <nav aria-label="Mobile navigation">
        {[...nav, ["Policies & FAQ", "/policies"]].map(([name, url]) => (
          <Link
            className="pet-nav-link"
            aria-current={pathname === url ? "page" : undefined}
            key={url}
            href={url}
            onClick={() => {
              if (ref.current) ref.current.open = false;
            }}
          >
            <PawPrint className="nav-paw" size={16} aria-hidden="true" />
            <span>{name}</span>
          </Link>
        ))}
      </nav>
    </details>
  );
}
