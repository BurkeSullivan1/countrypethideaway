"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PawPrint } from "lucide-react";
import { nav } from "@/lib/content";
export default function DesktopNav() {
  const pathname = usePathname();
  return <nav aria-label="Main navigation" className="desktop-nav">
    {nav.slice(0, 6).map(([name, url]) => <Link className="pet-nav-link" key={url} href={url} aria-current={pathname === url ? "page" : undefined}>
      <PawPrint className="nav-paw" size={15} aria-hidden="true" /><span>{name}</span>
    </Link>)}
  </nav>;
}
