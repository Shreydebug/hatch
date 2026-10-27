import Link from "next/link";

export function LogoMark({
  size = 27,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M3 11V3h8M21 3h8v8M29 21v8h-8M11 29H3v-8"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="square"
      />
      <path
        d="M11.5 16h9M16 11.5v9"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="square"
        opacity=".55"
      />
      <circle cx="16" cy="16" r="2.6" fill="currentColor" />
    </svg>
  );
}

export function Logo({
  href = "/",
  showTag = false,
  className,
}: {
  href?: string;
  showTag?: boolean;
  className?: string;
}) {
  return (
    <Link href={href} className={`brand ${className ?? ""}`} aria-label="HATCH home">
      <LogoMark className="logo-mark" />
      <span className="wordmark">HATCH</span>
      {showTag ? (
        <span className="brand-tag">
          Build. Share. Evolve.
        </span>
      ) : null}
    </Link>
  );
}
