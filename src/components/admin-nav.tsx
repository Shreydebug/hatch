"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/reports", label: "Reports", countKey: "reports" as const },
  { href: "/admin/users", label: "People" },
  { href: "/admin/projects", label: "Projects" },
];

export function AdminNav({ openReports }: { openReports: number }) {
  const pathname = usePathname();

  return (
    <nav className="admin-nav" aria-label="Moderation sections">
      {links.map((link) => {
        const active =
          link.href === "/admin"
            ? pathname === "/admin"
            : pathname === link.href || pathname.startsWith(`${link.href}/`);
        return (
          <Link
            key={link.href}
            href={link.href}
            data-active={active ? "true" : undefined}
          >
            <span>{link.label}</span>
            {link.countKey === "reports" && openReports > 0 ? (
              <span className="admin-nav-count">{openReports}</span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
