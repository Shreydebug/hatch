"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Play, X } from "lucide-react";
import type { AssetView } from "@/lib/types";

function isVideo(asset: AssetView) {
  return asset.mimeType.startsWith("video/");
}

export function MediaGallery({
  assets,
  title,
}: {
  assets: AssetView[];
  title: string;
}) {
  const [index, setIndex] = useState<number | null>(null);

  const close = useCallback(() => setIndex(null), []);
  const move = useCallback(
    (direction: number) => {
      setIndex((current) => {
        if (current === null) return current;
        const next = (current + direction + assets.length) % assets.length;
        return next;
      });
    },
    [assets.length],
  );

  useEffect(() => {
    if (index === null) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") close();
      if (event.key === "ArrowLeft") move(-1);
      if (event.key === "ArrowRight") move(1);
    }
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [index, close, move]);

  if (!assets.length) return null;
  const active = index === null ? null : assets[index];

  return (
    <>
      <div className="gallery-grid">
        {assets.map((asset, assetIndex) => (
          <button
            type="button"
            className="gallery-item"
            key={asset.id}
            onClick={() => setIndex(assetIndex)}
            aria-label={`Open ${isVideo(asset) ? "video" : "image"} ${assetIndex + 1} of ${assets.length}`}
          >
            {isVideo(asset) ? (
              <>
                <video src={asset.url} muted preload="metadata" playsInline />
                <span className="gallery-play">
                  <Play size={22} />
                </span>
              </>
            ) : (
              <img
                src={asset.url}
                alt={asset.alt || `${title} — media ${assetIndex + 1}`}
                loading={assetIndex === 0 ? "eager" : "lazy"}
              />
            )}
          </button>
        ))}
      </div>

      {active ? (
        <div
          className="gallery-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`${title} media viewer`}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) close();
          }}
        >
          <div className="lightbox-inner">
            <div className="lightbox-counter">
              {String((index ?? 0) + 1).padStart(2, "0")} /{" "}
              {String(assets.length).padStart(2, "0")}
            </div>
            <button
              type="button"
              className="lightbox-close"
              onClick={close}
              aria-label="Close media viewer"
            >
              <X size={15} />
            </button>
            {isVideo(active) ? (
              <video src={active.url} controls autoPlay playsInline />
            ) : (
              <img src={active.url} alt={active.alt || `${title} — media`} />
            )}
            {assets.length > 1 ? (
              <>
                <button
                  type="button"
                  className="lightbox-nav"
                  data-direction="prev"
                  onClick={() => move(-1)}
                  aria-label="Previous media"
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  className="lightbox-nav"
                  data-direction="next"
                  onClick={() => move(1)}
                  aria-label="Next media"
                >
                  <ChevronRight size={18} />
                </button>
              </>
            ) : null}
            <div className="lightbox-caption">
              {active.alt || `${title} — ${isVideo(active) ? "motion" : "still"} ${(index ?? 0) + 1}`}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
