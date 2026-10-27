"use client";

import { useRef, useState } from "react";
import {
  Image as ImageIcon,
  Loader2,
  Trash2,
  UploadCloud,
  Video,
} from "lucide-react";
import { Avatar } from "@/components/avatar";
import { useToast } from "@/components/providers";
import { apiRequest, errorMessage } from "@/lib/client-api";
import type { AssetView } from "@/lib/types";

const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const VIDEO_TYPES = new Set(["video/mp4", "video/webm"]);

function isVideo(asset: AssetView) {
  return asset.mimeType.startsWith("video/");
}

function fileType(file: File): "image" | "video" | null {
  if (IMAGE_TYPES.has(file.type)) return "image";
  if (VIDEO_TYPES.has(file.type)) return "video";
  const extension = file.name.split(".").pop()?.toLowerCase();
  if (extension && ["jpg", "jpeg", "png", "webp", "gif"].includes(extension)) return "image";
  if (extension && ["mp4", "webm"].includes(extension)) return "video";
  return null;
}

function validateFile(file: File): string | null {
  const kind = fileType(file);
  if (!kind) return `${file.name}: use JPEG, PNG, WebP, GIF, MP4, or WebM.`;
  const max =
    file.type === "image/gif"
      ? 12 * 1024 * 1024
      : kind === "video"
        ? 25 * 1024 * 1024
        : 10 * 1024 * 1024;
  if (file.size > max) {
    return `${file.name}: exceeds the ${Math.round(max / (1024 * 1024))} MB limit.`;
  }
  if (file.size < 16) return `${file.name}: the file looks empty.`;
  return null;
}

export function MediaUploader({
  assets,
  coverId,
  onChange,
  disabled = false,
  max = 10,
}: {
  assets: AssetView[];
  coverId: string | null;
  onChange: (next: { assets: AssetView[]; coverId: string | null }) => void;
  disabled?: boolean;
  max?: number;
}) {
  const { toast } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  const remaining = Math.max(0, max - assets.length);
  const coverCandidates = assets.filter((asset) => !isVideo(asset));

  function chooseCover(nextAssets: AssetView[], nextCoverId: string | null): string | null {
    if (nextCoverId && nextAssets.some((asset) => asset.id === nextCoverId)) {
      return nextCoverId;
    }
    return nextAssets.find((asset) => !isVideo(asset))?.id ?? null;
  }

  async function uploadFiles(files: File[]) {
    if (disabled || busy) return;
    setError("");
    if (!files.length) return;
    if (files.length > remaining) {
      setError(`You can add ${remaining} more ${remaining === 1 ? "file" : "files"}.`);
      return;
    }
    const invalid = files.map(validateFile).find(Boolean);
    if (invalid) {
      setError(invalid);
      return;
    }
    setBusy(true);
    const uploaded: AssetView[] = [];
    try {
      for (let index = 0; index < files.length; index += 1) {
        const file = files[index]!;
        setStatus(`Uploading ${index + 1} of ${files.length} — ${file.name}`);
        const form = new FormData();
        form.set("kind", fileType(file) === "video" ? "video" : "screenshot");
        form.set("file", file);
        const result = await apiRequest<{ asset: AssetView }>("/api/uploads", {
          method: "POST",
          formData: form,
        });
        uploaded.push(result.asset);
      }
      const nextAssets = [...assets, ...uploaded];
      const nextCover = coverId ?? chooseCover(nextAssets, null);
      onChange({ assets: nextAssets, coverId: nextCover });
      toast({
        title: uploaded.length === 1 ? "Media added" : `${uploaded.length} files added`,
        message: "Save the project to keep them attached.",
        tone: "success",
      });
    } catch (uploadError) {
      if (uploaded.length) {
        const nextAssets = [...assets, ...uploaded];
        onChange({ assets: nextAssets, coverId: coverId ?? chooseCover(nextAssets, null) });
      }
      const message = errorMessage(uploadError);
      setError(message);
      toast({ title: "Upload failed", message, tone: "error" });
    } finally {
      setBusy(false);
      setStatus("");
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function removeAsset(id: string) {
    const nextAssets = assets.filter((asset) => asset.id !== id);
    onChange({ assets: nextAssets, coverId: chooseCover(nextAssets, coverId === id ? null : coverId) });
  }

  return (
    <div>
      <label
        className="uploader"
        data-dragging={dragging ? "true" : undefined}
        data-busy={busy ? "true" : undefined}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          void uploadFiles(Array.from(event.dataTransfer.files));
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm"
          multiple
          disabled={disabled || busy || remaining === 0}
          onChange={(event) => void uploadFiles(Array.from(event.target.files ?? []))}
        />
        <span className="uploader-icon">
          {busy ? (
            <Loader2 size={22} style={{ animation: "spin 700ms linear infinite" }} />
          ) : (
            <UploadCloud size={22} />
          )}
        </span>
        <span className="uploader-title">
          {busy ? "Uploading securely…" : remaining === 0 ? "Media limit reached" : "Drop media here or choose files"}
        </span>
        <span className="uploader-sub">
          JPEG, PNG, WebP, GIF, MP4, WebM · images up to 10 MB, video up to 25 MB
          {remaining < max ? ` · ${remaining} slot${remaining === 1 ? "" : "s"} left` : ""}
        </span>
        {status ? <span className="uploader-status">{status}</span> : null}
      </label>
      {error ? (
        <p className="uploader-error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="upload-grid">
        {assets.length ? (
          assets.map((asset) => (
            <div className="upload-tile" key={asset.id}>
              {isVideo(asset) ? (
                <video src={asset.url} muted playsInline preload="metadata" />
              ) : (
                <img src={asset.url} alt={asset.alt || "Project media"} />
              )}
              {coverId === asset.id ? <span className="upload-tile-cover">Cover</span> : null}
              <div className="upload-tile-actions">
                {!isVideo(asset) ? (
                  <button
                    type="button"
                    onClick={() => onChange({ assets, coverId: asset.id })}
                    aria-label="Use as cover"
                    title="Use as cover"
                  >
                    <ImageIcon size={11} />
                  </button>
                ) : (
                  <span style={{ width: 24 }} />
                )}
                <button
                  type="button"
                  onClick={() => removeAsset(asset.id)}
                  aria-label="Remove media"
                  title="Remove"
                >
                  <Trash2 size={11} />
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="upload-empty">
            No media yet. A cover image makes the strongest first impression, but it is optional.
          </div>
        )}
      </div>

      {coverCandidates.length > 1 ? (
        <>
          <div className="wizard-upload-head" style={{ marginTop: 16 }}>
            <span className="wizard-upload-title">Cover image</span>
            <span className="wizard-upload-hint">Shown on cards and at the top of the project</span>
          </div>
          <div className="cover-picker" role="group" aria-label="Choose cover image">
            {coverCandidates.map((asset) => (
              <button
                type="button"
                key={asset.id}
                className="cover-option"
                data-active={coverId === asset.id ? "true" : undefined}
                onClick={() => onChange({ assets, coverId: asset.id })}
                aria-pressed={coverId === asset.id}
                aria-label={`Use ${asset.alt || "image"} as cover`}
              >
                <img src={asset.url} alt="" />
                <span>Cover</span>
              </button>
            ))}
          </div>
        </>
      ) : null}

      {assets.length && coverId ? (
        <p className="form-caption" style={{ marginTop: 10 }}>
          <Video size={10} style={{ verticalAlign: -1, marginRight: 4 }} />
          Videos cannot be covers. The selected cover is excluded from the gallery grid.
        </p>
      ) : null}
    </div>
  );
}

export function AvatarUploader({
  displayName,
  url,
  onChange,
  disabled = false,
}: {
  displayName: string;
  url: string | null;
  onChange: (next: { assetId: string | null; url: string | null }) => void;
  disabled?: boolean;
}) {
  const { toast } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function upload(file: File | undefined) {
    if (!file || busy) return;
    setError("");
    if (!IMAGE_TYPES.has(file.type) && !/\.(jpe?g|png|webp)$/i.test(file.name)) {
      setError("Use a JPEG, PNG, or WebP image.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError("Keep your avatar under 8 MB.");
      return;
    }
    setBusy(true);
    try {
      const form = new FormData();
      form.set("kind", "avatar");
      form.set("file", file);
      const result = await apiRequest<{ asset: AssetView }>("/api/uploads", {
        method: "POST",
        formData: form,
      });
      onChange({ assetId: result.asset.id, url: result.asset.url });
      toast({ title: "Avatar uploaded", message: "Save changes to keep it.", tone: "success" });
    } catch (uploadError) {
      setError(errorMessage(uploadError));
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="settings-avatar-row">
      <Avatar name={displayName} src={url} size="xl" />
      <div>
        <div className="settings-avatar-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => inputRef.current?.click()}
            disabled={disabled || busy}
          >
            {busy ? (
              <Loader2 size={11} style={{ animation: "spin 700ms linear infinite" }} />
            ) : (
              <UploadCloud size={11} />
            )}
            {busy ? "Uploading…" : url ? "Replace avatar" : "Upload avatar"}
          </button>
          {url ? (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onChange({ assetId: null, url: null })}
              disabled={disabled || busy}
            >
              Remove
            </button>
          ) : null}
        </div>
        <p className="form-caption" style={{ marginTop: 7 }}>
          Square images work best. Re-encoded to WebP and served through HATCH.
        </p>
        {error ? (
          <p className="uploader-error" role="alert">
            {error}
          </p>
        ) : null}
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          hidden
          onChange={(event) => void upload(event.target.files?.[0])}
        />
      </div>
    </div>
  );
}
