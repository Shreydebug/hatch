import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import {
  PasswordSettings,
  ProfileSettings,
  type SettingsPayload,
} from "@/components/settings-forms";
import { requirePageUser } from "@/lib/page-auth";
import { getSettingsUser } from "@/server/users";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Settings",
  description: "Edit your public profile, avatar, visibility, and password.",
};

export default async function SettingsPage() {
  const user = await requirePageUser("/settings");
  const data = await getSettingsUser(user);
  const payload: SettingsPayload = {
    user: data.user,
    email: data.email,
    avatar: data.avatar,
    skills: data.skills,
    interests: data.interests,
    profileVisibility: data.profileVisibility,
  };

  return (
    <div className="page">
      <div className="shell">
        <header className="form-page-head">
          <div>
            <span className="eyebrow">Your account</span>
            <h1 className="form-page-title">
              Settings, not <em>signals.</em>
            </h1>
            <p className="form-page-sub">
              Shape how your work is introduced. Nothing here is scored or ranked.
            </p>
          </div>
          <div className="action-cluster">
            <Link href={`/u/${data.user.username}`} className="btn btn-secondary">
              View public profile
            </Link>
            {user.role === "admin" ? (
              <Link href="/admin" className="btn btn-secondary">
                <ShieldCheck size={12} /> Moderation
              </Link>
            ) : null}
          </div>
        </header>

        <div className="settings-layout">
          <nav className="settings-nav" aria-label="Settings sections">
            <a href="#profile">Profile</a>
            <a href="#account">Account</a>
            <a href="#password">Password</a>
            <Link href="/studio">Studio</Link>
            <Link href="/notifications">Notifications</Link>
          </nav>
          <div className="settings-main">
            <ProfileSettings data={payload} />
            <PasswordSettings />
            <div className="notice" style={{ marginTop: 16 }}>
              <ShieldCheck size={14} />
              <span>
                HATCH never shows your email publicly. Sessions are httpOnly and
                expire; changing your password signs out every other browser.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
