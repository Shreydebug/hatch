import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ProjectForm } from "@/components/project-form";
import { requirePageUser } from "@/lib/page-auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Share a project",
  description:
    "Put work in progress on the bench: choose an honest stage, explain the ask, and publish a first version.",
};

export default async function SubmitPage() {
  await requirePageUser("/submit");

  return (
    <div className="page">
      <div className="shell">
        <header className="form-page-head">
          <div>
            <div className="detail-breadcrumbs" style={{ marginBottom: 12 }}>
              <Link href="/studio">Studio</Link>
              <span>/</span>
              <span>New project</span>
            </div>
            <span className="eyebrow">The open call</span>
            <h1 className="form-page-title">
              Put it on the <em>bench.</em>
            </h1>
            <p className="form-page-sub">
              Five short steps. Save as a draft whenever you like; publish when the
              introduction is honest enough to invite a real look.
            </p>
          </div>
          <Link href="/studio" className="btn btn-secondary">
            <ArrowLeft size={12} /> Back to studio
          </Link>
        </header>

        <ProjectForm mode="create" />
      </div>
    </div>
  );
}
