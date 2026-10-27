"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  Image as ImageIcon,
  Loader2,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { ChipInput } from "@/components/chip-input";
import { MediaUploader } from "@/components/asset-uploader";
import { useToast } from "@/components/providers";
import { apiRequest, ClientApiError, errorMessage } from "@/lib/client-api";
import {
  CATEGORIES,
  PREVIEW_TYPES,
  STAGES,
  TECH_SUGGESTIONS,
  type Category,
  type PreviewType,
  type Stage,
} from "@/lib/constants";
import type { AssetView, ProjectEditView } from "@/lib/types";

type Mode = "create" | "edit";
type Resource = { label: string; url: string };

type FormState = {
  title: string;
  tagline: string;
  description: string;
  category: Category;
  technologies: string[];
  stage: Stage;
  assets: AssetView[];
  coverId: string | null;
  repositoryUrl: string;
  demoUrl: string;
  docsUrl: string;
  resources: Resource[];
  previewType: PreviewType;
  feedbackRequested: boolean;
  feedbackPrompt: string;
  visibility: "public" | "unlisted";
  status: "draft" | "published";
  versionLabel: string;
  changeSummary: string;
};

const STEPS = [
  { key: "work", title: "The work", hint: "What it is and where it stands." },
  { key: "media", title: "Media", hint: "Cover, stills, and motion." },
  { key: "preview", title: "Preview & links", hint: "How people experience it." },
  { key: "feedback", title: "Feedback & visibility", hint: "What you want from the room." },
  { key: "review", title: "Review", hint: "A last look before it ships." },
] as const;

const FIELD_STEP: Record<string, number> = {
  title: 0,
  tagline: 0,
  description: 0,
  category: 0,
  technologies: 0,
  stage: 0,
  assetIds: 1,
  coverAssetId: 1,
  assets: 1,
  repositoryUrl: 2,
  demoUrl: 2,
  docsUrl: 2,
  resources: 2,
  previewType: 2,
  feedbackRequested: 3,
  feedbackPrompt: 3,
  visibility: 3,
  status: 3,
  versionLabel: 3,
  changeSummary: 3,
};

function initialForm(initial?: ProjectEditView): FormState {
  const cover = initial?.cover ?? null;
  const gallery = initial?.assets ?? [];
  const assets = cover ? [cover, ...gallery.filter((asset) => asset.id !== cover.id)] : gallery;
  return {
    title: initial?.title ?? "",
    tagline: initial?.tagline ?? "",
    description: initial?.description ?? "",
    category: initial?.category ?? "fullstack",
    technologies: initial?.technologies ?? [],
    stage: initial?.stage ?? "wip",
    assets,
    coverId: initial?.coverAssetId ?? cover?.id ?? null,
    repositoryUrl: initial?.repositoryUrl ?? "",
    demoUrl: initial?.demoUrl ?? "",
    docsUrl: initial?.docsUrl ?? "",
    resources: initial?.resources?.length ? initial.resources : [],
    previewType: initial?.previewType ?? "visual",
    feedbackRequested: initial?.feedbackRequested ?? false,
    feedbackPrompt: initial?.feedbackPrompt ?? "",
    visibility: initial?.visibility ?? "public",
    status: initial?.status === "draft" ? "draft" : "published",
    versionLabel: "",
    changeSummary: "",
  };
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="field-error">{message}</p>;
}

function StepRail({
  step,
  maxStep,
  onSelect,
}: {
  step: number;
  maxStep: number;
  onSelect: (index: number) => void;
}) {
  return (
    <nav className="wizard-rail" aria-label="Project form steps">
      <div className="wizard-steps">
        {STEPS.map((item, index) => (
          <button
            type="button"
            key={item.key}
            className="wizard-step"
            data-active={index === step ? "true" : undefined}
            data-done={index < step ? "true" : undefined}
            onClick={() => {
              if (index <= maxStep) onSelect(index);
            }}
            disabled={index > maxStep}
            style={{ background: "transparent", border: 0, textAlign: "left" }}
          >
            <span>
              {item.title}
              <span className="form-caption" style={{ display: "block", marginTop: 2 }}>
                {item.hint}
              </span>
            </span>
          </button>
        ))}
      </div>
      <p className="form-aside-note">
        {step < STEPS.length - 1
          ? "Every field can be edited later. Publishing a new iteration is what creates an immutable snapshot."
          : "Saving updates the current project. Use Publish iteration afterwards to preserve a snapshot in the history."}
      </p>
    </nav>
  );
}

export function ProjectForm({
  mode,
  initial,
}: {
  mode: Mode;
  initial?: ProjectEditView;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [form, setForm] = useState<FormState>(() => initialForm(initial));
  const [step, setStep] = useState(0);
  const [maxStep, setMaxStep] = useState(0);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function setResource(index: number, patch: Partial<Resource>) {
    setForm((current) => ({
      ...current,
      resources: current.resources.map((resource, resourceIndex) =>
        resourceIndex === index ? { ...resource, ...patch } : resource,
      ),
    }));
  }

  const galleryIds = useMemo(
    () => form.assets.filter((asset) => asset.id !== form.coverId).map((asset) => asset.id),
    [form.assets, form.coverId],
  );

  const previewMeta = PREVIEW_TYPES.find((option) => option.value === form.previewType);

  function validateStep(index: number): Record<string, string> {
    const issues: Record<string, string> = {};
    if (index === 0) {
      if (form.title.trim().length < 3) issues.title = "Give your project a name (3+ characters).";
      if (form.tagline.trim().length < 10) issues.tagline = "Write a one-line tagline (10+ characters).";
      if (form.description.trim().length < 30) {
        issues.description = "Tell us a little more (30+ characters).";
      }
      if (!form.technologies.length) issues.technologies = "Add at least one technology.";
    }
    if (index === 2) {
      if (form.previewType === "runnable") {
        issues.previewType = "Runnable environments are not enabled on this deployment.";
      }
      if (form.previewType === "hosted" && !form.demoUrl.trim()) {
        issues.demoUrl = "Add the deployed demo URL for a hosted preview.";
      }
      const partial = form.resources.find(
        (resource) => Boolean(resource.label.trim()) !== Boolean(resource.url.trim()),
      );
      if (partial) issues.resources = "Each resource needs both a label and a URL.";
      for (const resource of form.resources) {
        if (!resource.label.trim() || !resource.url.trim()) continue;
        try {
          const url = new URL(resource.url.trim());
          if (!["http:", "https:"].includes(url.protocol)) throw new Error("bad protocol");
        } catch {
          issues.resources = "Resource URLs must start with http:// or https://.";
        }
      }
    }
    if (index === 3) {
      if (form.feedbackRequested && !form.feedbackPrompt.trim()) {
        issues.feedbackPrompt = "Tell people what kind of feedback would be useful.";
      }
    }
    return issues;
  }

  function goTo(index: number) {
    if (index <= step) {
      setStep(index);
      return;
    }
    const issues = validateStep(step);
    if (Object.keys(issues).length) {
      setFields(issues);
      setError("A few fields need attention before continuing.");
      return;
    }
    setFields({});
    setError("");
    const next = Math.min(index, step + 1);
    setStep(next);
    setMaxStep((value) => Math.max(value, next));
  }

  function payload(status: "draft" | "published") {
    const cleanResources = form.resources
      .map((resource) => ({ label: resource.label.trim(), url: resource.url.trim() }))
      .filter((resource) => resource.label || resource.url);
    const urls = {
      repositoryUrl: form.repositoryUrl.trim() || (mode === "edit" ? null : undefined),
      demoUrl: form.demoUrl.trim() || (mode === "edit" ? null : undefined),
      docsUrl: form.docsUrl.trim() || (mode === "edit" ? null : undefined),
    };
    const base = {
      title: form.title.trim(),
      tagline: form.tagline.trim(),
      description: form.description.trim(),
      category: form.category,
      technologies: form.technologies,
      stage: form.stage,
      coverAssetId: form.coverId,
      assetIds: galleryIds,
      resources: cleanResources,
      previewType: form.previewType,
      feedbackRequested: form.feedbackRequested,
      feedbackPrompt:
        mode === "edit" ? form.feedbackPrompt.trim() : form.feedbackPrompt.trim() || undefined,
      visibility: form.visibility,
      ...urls,
    };
    if (mode === "create") {
      return {
        ...base,
        status,
        versionLabel: form.versionLabel.trim() || undefined,
        changeSummary: form.changeSummary.trim() || undefined,
      };
    }
    return base;
  }

  async function submit(status: "draft" | "published") {
    if (pending) return;
    const issues: Record<string, string> = {};
    for (let index = 0; index < 4; index += 1) Object.assign(issues, validateStep(index));
    if (Object.keys(issues).length) {
      setFields(issues);
      const first = Object.keys(issues)[0] ?? "title";
      const target = FIELD_STEP[first] ?? 0;
      setStep(target);
      setMaxStep((value) => Math.max(value, target));
      setError("A few fields need attention before saving.");
      return;
    }
    setPending(true);
    setError("");
    setFields({});
    try {
      if (mode === "create") {
        const result = await apiRequest<{
          id: string;
          slug: string;
          status: string;
          versionId: string | null;
        }>("/api/projects", { method: "POST", body: payload(status) });
        toast({
          title: status === "draft" ? "Draft saved" : "Project published",
          message:
            status === "draft"
              ? "Only you can see it until you publish."
              : "The first snapshot is now part of the project's history.",
          tone: "success",
        });
        router.push(status === "draft" ? "/studio" : `/project/${result.slug}`);
        router.refresh();
      } else {
        await apiRequest<{ id: string; slug: string }>(
          `/api/projects/${initial!.id}`,
          { method: "PATCH", body: payload(status) },
        );
        toast({
          title: "Changes saved",
          message:
            "Current project updated. Publish an iteration to capture an immutable snapshot.",
          tone: "success",
        });
        router.push(`/project/${initial!.slug}`);
        router.refresh();
      }
    } catch (submitError) {
      if (submitError instanceof ClientApiError) {
        setFields(submitError.fields);
        const first = Object.keys(submitError.fields)[0];
        if (first && FIELD_STEP[first] !== undefined) {
          setStep(FIELD_STEP[first]!);
          setMaxStep((value) => Math.max(value, FIELD_STEP[first]!));
        }
        setError(submitError.message);
      } else {
        setError(errorMessage(submitError));
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="wizard-layout">
      <StepRail step={step} maxStep={maxStep} onSelect={goTo} />

      <div className="wizard-main">
        {error ? (
          <div className="form-error-summary" role="alert" style={{ marginBottom: 14 }}>
            <AlertCircle size={14} />
            <span>{error}</span>
          </div>
        ) : null}

        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (step < STEPS.length - 1) goTo(step + 1);
            else void submit(mode === "edit" ? "published" : form.status);
          }}
          noValidate
        >
          {step === 0 ? (
            <div className="form-section">
              <div className="form-section-head">
                <div>
                  <h2 className="form-section-title">Describe the work</h2>
                  <p className="form-section-desc">
                    Be specific. The strongest projects explain the problem, the current
                    state, and the decision behind the build.
                  </p>
                </div>
                <span className="form-caption">01 / 05</span>
              </div>
              <div className="form-stack">
                <div className="field">
                  <label className="label" htmlFor="title">
                    Project name <span className="label-hint">Required · 90 max</span>
                  </label>
                  <input
                    id="title"
                    className="input"
                    value={form.title}
                    onChange={(event) => set("title", event.target.value)}
                    maxLength={90}
                    aria-invalid={Boolean(fields.title)}
                    placeholder="A short, memorable name"
                    autoFocus
                  />
                  <FieldError message={fields.title} />
                </div>

                <div className="field">
                  <label className="label" htmlFor="tagline">
                    Tagline <span className="label-hint">{form.tagline.length}/160</span>
                  </label>
                  <input
                    id="tagline"
                    className="input"
                    value={form.tagline}
                    onChange={(event) => set("tagline", event.target.value)}
                    maxLength={160}
                    aria-invalid={Boolean(fields.tagline)}
                    placeholder="One line that makes someone want to look closer."
                  />
                  <FieldError message={fields.tagline} />
                </div>

                <div className="form-grid">
                  <div className="field">
                    <label className="label" htmlFor="category">
                      Category
                    </label>
                    <select
                      id="category"
                      className="select"
                      value={form.category}
                      onChange={(event) => set("category", event.target.value as Category)}
                    >
                      {CATEGORIES.map((category) => (
                        <option key={category.value} value={category.value}>
                          {category.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label className="label" htmlFor="stage">
                      Stage
                    </label>
                    <select
                      id="stage"
                      className="select"
                      value={form.stage}
                      onChange={(event) => set("stage", event.target.value as Stage)}
                    >
                      {STAGES.filter((stage) => stage.value !== "archived").map((stage) => (
                        <option key={stage.value} value={stage.value}>
                          {stage.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="field">
                  <label className="label" htmlFor="technologies">
                    Technologies <span className="label-hint">Up to 10</span>
                  </label>
                  <ChipInput
                    id="technologies"
                    value={form.technologies}
                    onChange={(next) => set("technologies", next)}
                    suggestions={TECH_SUGGESTIONS}
                    max={10}
                    placeholder="Type a technology and press Enter"
                    ariaLabel="Project technologies"
                  />
                  <FieldError message={fields.technologies} />
                </div>

                <div className="field">
                  <label className="label" htmlFor="description">
                    Description <span className="label-hint">Markdown · 30+ characters</span>
                  </label>
                  <textarea
                    id="description"
                    className="textarea"
                    value={form.description}
                    onChange={(event) => set("description", event.target.value)}
                    maxLength={20000}
                    aria-invalid={Boolean(fields.description)}
                    placeholder={
                      "What is it?\nWhy did you build it?\nWhat is working, what is not, and what did you learn?\n\nUse Markdown for headings, lists, code, and links."
                    }
                    style={{ minHeight: 260 }}
                  />
                  <FieldError message={fields.description} />
                </div>
              </div>
            </div>
          ) : null}

          {step === 1 ? (
            <div className="form-section">
              <div className="form-section-head">
                <div>
                  <h2 className="form-section-title">Show the work</h2>
                  <p className="form-section-desc">
                    Upload a cover and supporting stills or short motion clips. Files are
                    signature-checked and re-encoded; nothing is executed.
                  </p>
                </div>
                <span className="form-caption">02 / 05</span>
              </div>
              <div className="wizard-upload-block">
                <div className="wizard-upload-head">
                  <span className="wizard-upload-title">Project media</span>
                  <span className="wizard-upload-hint">10 files max · cover included</span>
                </div>
                <MediaUploader
                  assets={form.assets}
                  coverId={form.coverId}
                  onChange={({ assets, coverId }) => {
                    set("assets", assets);
                    set("coverId", coverId);
                  }}
                />
              </div>
              <div className="notice" style={{ marginTop: 18 }}>
                <ImageIcon size={14} />
                <span>
                  Thumbnails are the one place color is allowed to lead. Choose a cover
                  that still reads at card size. The cover is shown separately from the
                  gallery.
                </span>
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="form-section">
              <div className="form-section-head">
                <div>
                  <h2 className="form-section-title">Preview & links</h2>
                  <p className="form-section-desc">
                    Decide how people encounter the project. Hosted demos are embedded
                    only when the host allows it; the external link always works.
                  </p>
                </div>
                <span className="form-caption">03 / 05</span>
              </div>
              <div className="form-stack">
                <div className="field">
                  <span className="label">Preview type</span>
                  <div className="preview-choice">
                    {PREVIEW_TYPES.map((option) => (
                      <button
                        type="button"
                        key={option.value}
                        className="preview-option"
                        data-active={form.previewType === option.value ? "true" : undefined}
                        onClick={() => set("previewType", option.value)}
                        disabled={option.value === "runnable"}
                        aria-pressed={form.previewType === option.value}
                      >
                        <span className="preview-option-title">
                          {option.value === "hosted" ? <Eye size={11} /> : null}
                          {option.label}
                        </span>
                        <span className="preview-option-copy">{option.description}</span>
                        {option.value === "runnable" ? (
                          <span className="preview-option-flag">Unavailable</span>
                        ) : null}
                      </button>
                    ))}
                  </div>
                  <FieldError message={fields.previewType} />
                </div>

                <div className="form-grid">
                  <div className="field">
                    <label className="label" htmlFor="demoUrl">
                      Demo URL
                      {form.previewType === "hosted" ? (
                        <span className="label-hint">Required for hosted</span>
                      ) : (
                        <span className="label-hint">Optional</span>
                      )}
                    </label>
                    <input
                      id="demoUrl"
                      className="input"
                      type="url"
                      value={form.demoUrl}
                      onChange={(event) => set("demoUrl", event.target.value)}
                      aria-invalid={Boolean(fields.demoUrl)}
                      placeholder="https://your-demo.example"
                    />
                    <FieldError message={fields.demoUrl} />
                  </div>
                  <div className="field">
                    <label className="label" htmlFor="repositoryUrl">
                      Repository <span className="label-hint">Optional</span>
                    </label>
                    <input
                      id="repositoryUrl"
                      className="input"
                      type="url"
                      value={form.repositoryUrl}
                      onChange={(event) => set("repositoryUrl", event.target.value)}
                      aria-invalid={Boolean(fields.repositoryUrl)}
                      placeholder="https://github.com/you/project"
                    />
                    <FieldError message={fields.repositoryUrl} />
                  </div>
                </div>

                <div className="field">
                  <label className="label" htmlFor="docsUrl">
                    Documentation <span className="label-hint">Optional</span>
                  </label>
                  <input
                    id="docsUrl"
                    className="input"
                    type="url"
                    value={form.docsUrl}
                    onChange={(event) => set("docsUrl", event.target.value)}
                    aria-invalid={Boolean(fields.docsUrl)}
                    placeholder="https://docs.example"
                  />
                  <FieldError message={fields.docsUrl} />
                </div>

                <div className="field">
                  <span className="label">
                    Additional resources <span className="label-hint">Up to 5</span>
                  </span>
                  <div className="resource-list">
                    {form.resources.map((resource, index) => (
                      <div className="resource-row" key={index}>
                        <input
                          className="input resource-label"
                          value={resource.label}
                          onChange={(event) => setResource(index, { label: event.target.value })}
                          placeholder="Label"
                          maxLength={60}
                          aria-label={`Resource ${index + 1} label`}
                        />
                        <input
                          className="input"
                          type="url"
                          value={resource.url}
                          onChange={(event) => setResource(index, { url: event.target.value })}
                          placeholder="https://…"
                          aria-label={`Resource ${index + 1} URL`}
                        />
                        <button
                          type="button"
                          className="resource-remove"
                          onClick={() =>
                            set(
                              "resources",
                              form.resources.filter((_, resourceIndex) => resourceIndex !== index),
                            )
                          }
                          aria-label="Remove resource"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))}
                    {form.resources.length < 5 ? (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ alignSelf: "flex-start" }}
                        onClick={() =>
                          set("resources", [...form.resources, { label: "", url: "" }])
                        }
                      >
                        <Plus size={11} /> Add a resource
                      </button>
                    ) : null}
                  </div>
                  <FieldError message={fields.resources} />
                  <p className="hint">
                    Link design files, a changelog, a walkthrough, or a paper. Every link
                    opens with an external-link warning.
                  </p>
                </div>
              </div>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="form-section">
              <div className="form-section-head">
                <div>
                  <h2 className="form-section-title">Feedback & visibility</h2>
                  <p className="form-section-desc">
                    Ask for the review you actually need. Specific requests produce
                    specific, usable notes.
                  </p>
                </div>
                <span className="form-caption">04 / 05</span>
              </div>
              <div className="form-stack">
                <label className="checkbox">
                  <input
                    type="checkbox"
                    checked={form.feedbackRequested}
                    onChange={(event) => set("feedbackRequested", event.target.checked)}
                  />
                  <span>
                    <strong style={{ fontWeight: 500 }}>Ask for feedback.</strong> Adds the
                    project to the “Need Feedback” feed and shows a callout at the top of
                    the discussion.
                  </span>
                </label>
                {form.feedbackRequested ? (
                  <div className="field">
                    <label className="label" htmlFor="feedbackPrompt">
                      What should people look at? <span className="label-hint">500 max</span>
                    </label>
                    <textarea
                      id="feedbackPrompt"
                      className="textarea"
                      value={form.feedbackPrompt}
                      onChange={(event) => set("feedbackPrompt", event.target.value)}
                      maxLength={500}
                      aria-invalid={Boolean(fields.feedbackPrompt)}
                      placeholder="For example: Is the first-run flow legible without reading the README? I am unsure the keyboard navigation matches the visual order."
                      style={{ minHeight: 100 }}
                    />
                    <FieldError message={fields.feedbackPrompt} />
                  </div>
                ) : null}

                <div className="form-grid">
                  <div className="field">
                    <label className="label" htmlFor="visibility">
                      Visibility
                    </label>
                    <select
                      id="visibility"
                      className="select"
                      value={form.visibility}
                      onChange={(event) =>
                        set("visibility", event.target.value as "public" | "unlisted")
                      }
                    >
                      <option value="public">Public — in feeds and search</option>
                      <option value="unlisted">Unlisted — link only</option>
                    </select>
                    <p className="hint">
                      Unlisted projects stay out of feeds and search. Anyone with the link
                      can still open a published project.
                    </p>
                  </div>
                  {mode === "create" ? (
                    <div className="field">
                      <label className="label" htmlFor="status">
                        First release
                      </label>
                      <select
                        id="status"
                        className="select"
                        value={form.status}
                        onChange={(event) =>
                          set("status", event.target.value as "draft" | "published")
                        }
                      >
                        <option value="published">Publish now</option>
                        <option value="draft">Save as draft</option>
                      </select>
                      <p className="hint">
                        Drafts are visible only to you and can be published from the
                        studio.
                      </p>
                    </div>
                  ) : (
                    <div className="field">
                      <span className="label">Current state</span>
                      <div className="notice" style={{ minHeight: 43 }}>
                        <span>
                          This project is <strong>{initial?.status}</strong> · version{" "}
                          {initial?.versionNumber ?? 0}
                          {initial?.currentVersionLabel
                            ? ` · ${initial.currentVersionLabel}`
                            : ""}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {mode === "create" && form.status === "published" ? (
                  <div className="form-grid">
                    <div className="field">
                      <label className="label" htmlFor="versionLabel">
                        Version label <span className="label-hint">Optional</span>
                      </label>
                      <input
                        id="versionLabel"
                        className="input"
                        value={form.versionLabel}
                        onChange={(event) => set("versionLabel", event.target.value)}
                        placeholder="v1"
                        maxLength={20}
                      />
                    </div>
                    <div className="field">
                      <label className="label" htmlFor="changeSummary">
                        Release note <span className="label-hint">Optional</span>
                      </label>
                      <input
                        id="changeSummary"
                        className="input"
                        value={form.changeSummary}
                        onChange={(event) => set("changeSummary", event.target.value)}
                        placeholder="Initial publication."
                        maxLength={200}
                      />
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}

          {step === 4 ? (
            <div className="form-stack">
              <div className="form-section">
                <div className="form-section-head">
                  <div>
                    <h2 className="form-section-title">Review</h2>
                    <p className="form-section-desc">
                      Check the details below. {mode === "create"
                        ? "Publishing creates the first immutable version snapshot."
                        : "Saving updates the current project; the iteration history is untouched."}
                    </p>
                  </div>
                  <span className="form-caption">05 / 05</span>
                </div>
                <dl className="wizard-review">
                  <div>
                    <dt>Name</dt>
                    <dd>{form.title || "—"}</dd>
                  </div>
                  <div>
                    <dt>Category</dt>
                    <dd>{CATEGORIES.find((c) => c.value === form.category)?.label}</dd>
                  </div>
                  <div>
                    <dt>Stage</dt>
                    <dd>{STAGES.find((s) => s.value === form.stage)?.label}</dd>
                  </div>
                  <div>
                    <dt>Technologies</dt>
                    <dd>{form.technologies.join(", ") || "—"}</dd>
                  </div>
                  <div>
                    <dt>Tagline</dt>
                    <dd>{form.tagline || "—"}</dd>
                  </div>
                  <div>
                    <dt>Preview</dt>
                    <dd>{previewMeta?.label ?? form.previewType}</dd>
                  </div>
                  <div>
                    <dt>Media</dt>
                    <dd>
                      {form.assets.length} file{form.assets.length === 1 ? "" : "s"}
                      {form.coverId ? " · cover selected" : " · no cover"}
                    </dd>
                  </div>
                  <div>
                    <dt>Feedback</dt>
                    <dd>{form.feedbackRequested ? "Requested" : "Not requested"}</dd>
                  </div>
                  <div>
                    <dt>Visibility</dt>
                    <dd>{form.visibility === "public" ? "Public" : "Unlisted"}</dd>
                  </div>
                  <div>
                    <dt>Release</dt>
                    <dd>
                      {mode === "edit"
                        ? initial?.status
                        : form.status === "published"
                          ? "Publish immediately"
                          : "Save as draft"}
                    </dd>
                  </div>
                </dl>
                <div className="notice" style={{ marginTop: 16 }}>
                  <Check size={14} />
                  <span>
                    HATCH never executes uploaded code. Hosted demos load only after an
                    explicit action, inside a sandboxed frame, with an external link as a
                    fallback.
                  </span>
                </div>
              </div>
            </div>
          ) : null}

          <div className="wizard-footer">
            <span className="wizard-footer-note">
              {mode === "edit"
                ? "Iterations are immutable. Saving here changes the current state only."
                : "You can keep editing after publishing. The first snapshot is preserved."}
            </span>
            <div className="action-cluster">
              {step > 0 ? (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setStep((value) => value - 1)}
                  disabled={pending}
                >
                  <ArrowLeft size={12} /> Back
                </button>
              ) : null}
              {step < STEPS.length - 1 ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => goTo(step + 1)}
                >
                  Continue <ArrowRight size={12} />
                </button>
              ) : (
                <>
                  {mode === "create" && form.status === "published" ? (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => void submit("draft")}
                      disabled={pending}
                    >
                      {pending ? (
                        <Loader2 size={12} style={{ animation: "spin 700ms linear infinite" }} />
                      ) : (
                        <Save size={12} />
                      )}
                      Save draft
                    </button>
                  ) : null}
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={pending}
                  >
                    {pending ? (
                      <Loader2 size={12} style={{ animation: "spin 700ms linear infinite" }} />
                    ) : mode === "create" ? (
                      <ArrowRight size={12} />
                    ) : (
                      <Save size={12} />
                    )}
                    {pending
                      ? "Saving…"
                      : mode === "create"
                        ? form.status === "draft"
                          ? "Save draft"
                          : "Publish project"
                        : "Save changes"}
                  </button>
                </>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
