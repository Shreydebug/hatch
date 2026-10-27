import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

function safeHref(href: string | undefined): string | null {
  if (!href) return null;
  if (href.startsWith("/") || href.startsWith("#")) return href;
  try {
    const url = new URL(href);
    if (url.protocol === "http:" || url.protocol === "https:" || url.protocol === "mailto:") {
      return url.toString();
    }
  } catch {
    return null;
  }
  return null;
}

export function Markdown({ children }: { children: string }) {
  return (
    <div className="markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children: linkChildren }) => {
            const safe = safeHref(href);
            if (!safe) return <span>{linkChildren}</span>;
            const external = safe.startsWith("http");
            return (
              <a
                href={safe}
                {...(external
                  ? { target: "_blank", rel: "noopener noreferrer nofollow ugc" }
                  : {})}
              >
                {linkChildren}
              </a>
            );
          },
          img: ({ src, alt }) => {
            const safe = safeHref(typeof src === "string" ? src : undefined);
            if (!safe) return null;
            return (
              <a
                href={safe}
                target="_blank"
                rel="noopener noreferrer nofollow ugc"
                className="inline-link"
              >
                {alt || "Open image"}
              </a>
            );
          },
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
