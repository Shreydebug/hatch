import Link from "next/link";
import { Logo } from "@/components/logo";

const columns = [
  {
    title: "Discover",
    links: [
      { href: "/explore", label: "Explore projects" },
      { href: "/topics", label: "Topics" },
      { href: "/explore?mode=feedback", label: "Needs feedback" },
      { href: "/explore?mode=shipped", label: "Just shipped" },
    ],
  },
  {
    title: "Build",
    links: [
      { href: "/submit", label: "Submit a project" },
      { href: "/studio", label: "Your studio" },
      { href: "/saved", label: "Saved work" },
      { href: "/notifications", label: "Notifications" },
    ],
  },
  {
    title: "HATCH",
    links: [
      { href: "/about", label: "How it works" },
      { href: "/about#ranking", label: "Ranking, openly" },
      { href: "/about#security", label: "Safety & security" },
      { href: "/signup", label: "Create an account" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="shell">
        <div className="footer-top">
          <div className="footer-brand">
            <Logo />
            <p className="footer-statement">
              A place for work that is still becoming. Share the sketch, invite the
              scrutiny, publish the <em>next version</em>.
            </p>
            <span className="eyebrow">Build. Share. Evolve.</span>
          </div>
          {columns.map((column) => (
            <div key={column.title}>
              <div className="footer-col-title">{column.title}</div>
              <div className="footer-links">
                {column.links.map((link) => (
                  <Link key={`${column.title}-${link.label}`} href={link.href}>
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} HATCH — independent and human-run</span>
          <div className="footer-bottom-links">
            <Link href="/about">About</Link>
            <Link href="/about#guidelines">Guidelines</Link>
            <Link href="/api/health">Status</Link>
          </div>
        </div>
        <div className="footer-wordmark" aria-hidden="true">
          HATCH
        </div>
      </div>
    </footer>
  );
}
