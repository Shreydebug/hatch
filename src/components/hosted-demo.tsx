"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, ArrowUpRight, ExternalLink, Loader2, Play } from "lucide-react";

type DemoState = "idle" | "loading" | "loaded" | "failed";

export function HostedDemo({
  url,
  title,
  sample = false,
}: {
  url: string;
  title: string;
  sample?: boolean;
}) {
  const [state, setState] = useState<DemoState>("idle");
  const timerRef = useRef<number | null>(null);
  const local = sample || url.startsWith("/");

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  function start() {
    setState("loading");
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setState((current) => (current === "loading" ? "failed" : current));
    }, 9000);
  }

  function onLoad() {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setState("loaded");
  }

  return (
    <section className="demo-panel" aria-label="Hosted demo">
      <div className="demo-head">
        <span className="demo-title">
          <Play size={11} />
          Hosted demo · {local ? "local sample" : "external content"}
        </span>
        <a
          className="text-link"
          href={url}
          target="_blank"
          rel="noopener noreferrer nofollow"
        >
          Open externally <ArrowUpRight size={11} />
        </a>
      </div>
      <div className="demo-frame" data-loaded={state === "loaded" ? "true" : "false"}>
        {state === "idle" ? (
          <div className="demo-frame-actions">
            <div className="demo-placeholder-title">Experience {title}</div>
            <p className="demo-placeholder-copy">
              {local
                ? "This sample demo is served by HATCH. It runs in a sandboxed frame and does not execute uploaded code."
                : "The deployed app loads in a sandboxed frame. Some hosts refuse to be embedded; the external link always works."}
            </p>
            <button type="button" className="btn btn-primary btn-sm" onClick={start}>
              <Play size={12} />
              Load demo
            </button>
          </div>
        ) : null}
        {state === "loading" ? (
          <div className="demo-frame-loading">
            <Loader2 size={17} style={{ animation: "spin 700ms linear infinite" }} />
            Waiting for the host to respond…
          </div>
        ) : null}
        {state === "failed" ? (
          <div className="demo-frame-actions">
            <AlertTriangle size={20} />
            <div className="demo-placeholder-title">The demo did not load</div>
            <p className="demo-placeholder-copy">
              {local
                ? "The local sample did not load. Open it directly to inspect the static demo."
                : "The host may block embedding, be offline, or take too long. This is not a HATCH-hosted runtime — open the deployed app directly instead."}
            </p>
            <a
              className="btn btn-primary btn-sm"
              href={url}
              target="_blank"
              rel="noopener noreferrer nofollow"
            >
              <ExternalLink size={12} />
              Open demo externally
            </a>
          </div>
        ) : null}
        {state !== "idle" && state !== "failed" ? (
          <iframe
            src={url}
            title={`${title} hosted demo`}
            sandbox="allow-scripts allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox"
            referrerPolicy="no-referrer"
            loading="lazy"
            onLoad={onLoad}
            onError={() => setState("failed")}
          />
        ) : null}
      </div>
      <div className="demo-fallback">
        {local
          ? "Sample demo content served by HATCH. Nothing is executed from uploaded files."
          : "Demos are third-party content. HATCH does not execute uploaded code. If the frame stays blank, the site blocks embedding — use “Open externally”."}
      </div>
    </section>
  );
}
