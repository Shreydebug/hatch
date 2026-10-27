import { initials } from "@/lib/format";

type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl" | "hero";

export function Avatar({
  name,
  src,
  size = "md",
  sample = false,
  className,
}: {
  name: string;
  src?: string | null;
  size?: AvatarSize;
  sample?: boolean;
  className?: string;
}) {
  return (
    <span
      className={`avatar ${className ?? ""}`}
      data-size={size}
      data-sample={sample ? "true" : undefined}
      title={name}
      aria-hidden={src ? undefined : true}
    >
      {src ? (
        <img src={src} alt="" loading="lazy" />
      ) : (
        <span>{initials(name)}</span>
      )}
    </span>
  );
}
