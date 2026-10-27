"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, KeyRound, Loader2, Save } from "lucide-react";
import { AvatarUploader } from "@/components/asset-uploader";
import { ChipInput } from "@/components/chip-input";
import { useToast } from "@/components/providers";
import { apiRequest, ClientApiError, errorMessage } from "@/lib/client-api";
import { TECH_SUGGESTIONS } from "@/lib/constants";
import type { AssetView, ProfileVisibility, PublicUser } from "@/lib/types";

export type SettingsPayload = {
  user: PublicUser;
  email: string;
  avatar: AssetView | null;
  skills: string[];
  interests: string[];
  profileVisibility: ProfileVisibility;
};

export function ProfileSettings({ data }: { data: SettingsPayload }) {
  const router = useRouter();
  const { toast } = useToast();
  const [displayName, setDisplayName] = useState(data.user.displayName);
  const [bio, setBio] = useState(data.user.bio);
  const [website, setWebsite] = useState(data.user.website ?? "");
  const [location, setLocation] = useState(data.user.location ?? "");
  const [skills, setSkills] = useState(data.skills);
  const [interests, setInterests] = useState(data.interests);
  const [visibility, setVisibility] = useState<ProfileVisibility>(
    data.profileVisibility,
  );
  const [avatarId, setAvatarId] = useState<string | null>(data.avatar?.id ?? null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(
    data.avatar?.url ?? data.user.avatarUrl ?? null,
  );
  const [initialAvatarId] = useState<string | null>(data.avatar?.id ?? null);
  const [pending, setPending] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setSaved(false);
    setError("");
    setFields({});
    try {
      await apiRequest("/api/me", {
        method: "PATCH",
        body: {
          displayName: displayName.trim(),
          bio: bio.trim(),
          website: website.trim(),
          location: location.trim(),
          skills,
          interests,
          profileVisibility: visibility,
          ...(avatarId !== initialAvatarId ? { avatarAssetId: avatarId } : {}),
        },
      });
      setSaved(true);
      toast({ title: "Profile updated", tone: "success" });
      router.refresh();
    } catch (submitError) {
      if (submitError instanceof ClientApiError) {
        setFields(submitError.fields);
        setError(submitError.message);
      } else {
        setError(errorMessage(submitError));
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      {error ? (
        <div className="form-error-summary" role="alert" style={{ marginBottom: 14 }}>
          {error}
        </div>
      ) : null}

      <section className="settings-section" id="profile">
        <div className="settings-section-head">
          <h2 className="settings-section-title">Public profile</h2>
          <p className="settings-section-desc">
            This is how your work is introduced to the community. Your email stays
            private.
          </p>
        </div>

        <div className="form-stack">
          <AvatarUploader
            displayName={displayName || data.user.displayName}
            url={avatarUrl}
            onChange={(next) => {
              setAvatarId(next.assetId);
              setAvatarUrl(next.url);
              setSaved(false);
            }}
            disabled={pending}
          />

          <div className="form-grid">
            <div className="field">
              <label className="label" htmlFor="settings-name">
                Display name
              </label>
              <input
                id="settings-name"
                className="input"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                maxLength={60}
                autoComplete="name"
                aria-invalid={fields.displayName ? "true" : undefined}
              />
              {fields.displayName ? (
                <p className="field-error">{fields.displayName}</p>
              ) : null}
            </div>
            <div className="field">
              <label className="label" htmlFor="settings-location">
                Location
                <span className="label-hint">Optional</span>
              </label>
              <input
                id="settings-location"
                className="input"
                value={location}
                onChange={(event) => setLocation(event.target.value)}
                maxLength={80}
                autoComplete="address-level2"
              />
            </div>
          </div>

          <div className="field">
            <label className="label" htmlFor="settings-bio">
              Bio
              <span className="label-hint">{bio.length} / 600</span>
            </label>
            <textarea
              id="settings-bio"
              className="textarea"
              value={bio}
              onChange={(event) => setBio(event.target.value)}
              maxLength={600}
              rows={4}
              placeholder="What do you build, and what are you learning?"
            />
            {fields.bio ? <p className="field-error">{fields.bio}</p> : null}
          </div>

          <div className="field">
            <label className="label" htmlFor="settings-website">
              Website
              <span className="label-hint">Optional</span>
            </label>
            <input
              id="settings-website"
              className="input"
              value={website}
              onChange={(event) => setWebsite(event.target.value)}
              placeholder="https://"
              inputMode="url"
              aria-invalid={fields.website ? "true" : undefined}
            />
            {fields.website ? (
              <p className="field-error">{fields.website}</p>
            ) : null}
          </div>

          <div className="field">
            <span className="label">Skills</span>
            <ChipInput
              value={skills}
              onChange={setSkills}
              suggestions={TECH_SUGGESTIONS}
              placeholder="Add a skill and press Enter"
              max={12}
              ariaLabel="Skills"
            />
          </div>

          <div className="field">
            <span className="label">Interests</span>
            <ChipInput
              value={interests}
              onChange={setInterests}
              suggestions={["Accessibility", "Design systems", "Open source", "Agents", "Data viz", "Performance"]}
              placeholder="Add an interest and press Enter"
              max={12}
              ariaLabel="Interests"
            />
          </div>

          <div className="field">
            <label className="label" htmlFor="settings-visibility">
              Profile visibility
            </label>
            <select
              id="settings-visibility"
              className="select"
              value={visibility}
              onChange={(event) =>
                setVisibility(event.target.value as ProfileVisibility)
              }
            >
              <option value="public">Public — anyone can see your profile and projects</option>
              <option value="private">Private — only you and moderators can see your work</option>
            </select>
          </div>

          <div className="form-actions">
            {saved ? (
              <span className="form-success">
                <Check size={12} /> Saved
              </span>
            ) : null}
            <button type="submit" className="btn btn-primary" disabled={pending}>
              {pending ? (
                <Loader2 size={12} style={{ animation: "spin 700ms linear infinite" }} />
              ) : (
                <Save size={12} />
              )}
              {pending ? "Saving…" : "Save profile"}
            </button>
          </div>
        </div>
      </section>

      <section className="settings-section" id="account">
        <div className="settings-section-head">
          <h2 className="settings-section-title">Account</h2>
          <p className="settings-section-desc">
            Your sign-in address is never shown publicly.
          </p>
        </div>
        <div className="kv-list">
          <div className="kv-row">
            <span className="kv-key">Email</span>
            <span className="kv-value settings-email">{data.email}</span>
          </div>
          <div className="kv-row">
            <span className="kv-key">Username</span>
            <span className="kv-value mono">@{data.user.username}</span>
          </div>
          <div className="kv-row">
            <span className="kv-key">Member since</span>
            <span className="kv-value">
              {new Date(data.user.createdAt).toLocaleDateString(undefined, {
                year: "numeric",
                month: "long",
              })}
            </span>
          </div>
        </div>
      </section>
    </form>
  );
}

export function PasswordSettings() {
  const router = useRouter();
  const { toast } = useToast();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [changed, setChanged] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (pending) return;
    setError("");
    setFields({});
    setChanged(false);
    if (newPassword !== confirmPassword) {
      setFields({ confirmPassword: "The new passwords do not match." });
      return;
    }
    setPending(true);
    try {
      await apiRequest("/api/me/password", {
        method: "POST",
        body: { currentPassword, newPassword },
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setChanged(true);
      toast({
        title: "Password changed",
        message: "Other sessions were signed out.",
        tone: "success",
      });
      router.refresh();
    } catch (submitError) {
      if (submitError instanceof ClientApiError) {
        setFields(submitError.fields);
        setError(submitError.message);
      } else {
        setError(errorMessage(submitError));
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <section className="settings-section settings-danger" id="password">
        <div className="settings-section-head">
          <h2 className="settings-section-title">Password</h2>
          <p className="settings-section-desc">
            Changing your password signs out every other session. This browser stays
            signed in.
          </p>
        </div>

        {error ? (
          <div className="form-error-summary" role="alert" style={{ marginBottom: 14 }}>
            {error}
          </div>
        ) : null}

        <div className="form-stack">
          <div className="field">
            <label className="label" htmlFor="current-password">
              Current password
            </label>
            <input
              id="current-password"
              className="input"
              type="password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              autoComplete="current-password"
              aria-invalid={fields.currentPassword ? "true" : undefined}
            />
            {fields.currentPassword ? (
              <p className="field-error">{fields.currentPassword}</p>
            ) : null}
          </div>
          <div className="form-grid">
            <div className="field">
              <label className="label" htmlFor="new-password">
                New password
              </label>
              <input
                id="new-password"
                className="input"
                type="password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                autoComplete="new-password"
                minLength={10}
                aria-invalid={fields.newPassword ? "true" : undefined}
              />
              {fields.newPassword ? (
                <p className="field-error">{fields.newPassword}</p>
              ) : null}
            </div>
            <div className="field">
              <label className="label" htmlFor="confirm-password">
                Confirm new password
              </label>
              <input
                id="confirm-password"
                className="input"
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                autoComplete="new-password"
                minLength={10}
                aria-invalid={fields.confirmPassword ? "true" : undefined}
              />
              {fields.confirmPassword ? (
                <p className="field-error">{fields.confirmPassword}</p>
              ) : null}
            </div>
          </div>
          <p className="hint">
            Use at least 10 characters. Length is more useful than a single clever
            substitution.
          </p>
          <div className="form-actions">
            {changed ? (
              <span className="form-success">
                <Check size={12} /> Password updated
              </span>
            ) : null}
            <button type="submit" className="btn btn-primary" disabled={pending}>
              {pending ? (
                <Loader2 size={12} style={{ animation: "spin 700ms linear infinite" }} />
              ) : (
                <KeyRound size={12} />
              )}
              {pending ? "Changing…" : "Change password"}
            </button>
          </div>
        </div>
      </section>
    </form>
  );
}
