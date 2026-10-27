import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ObjectId } from "mongodb";
import { ArrowLeft, ArrowUpRight, GitCommit, ShieldAlert } from "lucide-react";
import { ProjectForm } from "@/components/project-form";
import { StatusBadge } from "@/components/ui";
import { requirePageUser } from "@/lib/page-auth";
import { getProjectForEdit } from "@/server/projects";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Edit project",
  description: "Update the current state of your project. Publishing an iteration is what creates history.",
};

function parseId(value: string): ObjectId | null {
  return /^[a-fA-F0-9]{24}$/.test(value) ? new ObjectId(value) : null;
}

export default async function EditProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requirePageUser();
  const { id } = await params;
  const projectId = parseId(id);
  if (!projectId) notFound();
  const project = await getProjectForEdit(projectId, user);
  if (!project) notFound();

  return (
    <div className="page">
      <div className="shell">
        <header className="form-page-head">
          <div>
            <div className="detail-breadcrumbs" style={{ marginBottom: 12 }}>
              <Link href="/studio">Studio</Link>
              <span>/</span>
              <Link href={`/project/${project.slug}`}>{project.title}</Link>
              <span>/</span>
              <span>Edit</span>
            </div>
            <span className="eyebrow">Current state</span>
            <h1 className="form-page-title">
              Edit the <em>work.</em>
            </h1>
            <p className="form-page-sub">
              Saving updates the project as it appears now. The published iteration
              history is not altered.
            </p>
          </div>
          <div className="action-cluster">
            <Link href={`/project/${project.slug}`} className="btn btn-secondary">
              View project <ArrowUpRight size={12} />
            </Link>
            {project.status === "published" ? (
              <Link
                href={`/studio/${project.id}/iterate`}
                className="btn btn-primary"
              >
                <GitCommit size={12} /> Iterate
              </Link>
            ) : null}
            <Link href="/studio" className="btn btn-ghost">
              <ArrowLeft size={12} /> Studio
            </Link>
          </div>
        </header>

        <div className="meta-row" style={{ marginTop: 16 }}>
          <StatusBadge status={project.status} />
          {project.currentVersionLabel ? (
            <>
              <span className="divider-dot" />
              <span>Current snapshot {project.currentVersionLabel}</span>
            </>
          ) : (
            <>
              <span className="divider-dot" />
              <span>No snapshot yet</span>
            </>
          )}
          <span className="divider-dot" />
          <span>
            Updated{" "}
            {new Date(project.updatedAt).toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </span>
        </div>

        {project.moderationStatus === "hidden" ? (
          <div className="notice" data-tone="warning" style={{ marginTop: 16 }}>
            <ShieldAlert size={14} />
            <span>
              This project is hidden from public view pending moderator review. You
              can still edit it, but it will not appear in feeds or on your public
              profile.
            </span>
          </div>
        ) : null}

        <ProjectForm mode="edit" initial={project} />
      </div>
    </div>
  );
}
