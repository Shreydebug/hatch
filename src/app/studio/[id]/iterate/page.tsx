import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ObjectId } from "mongodb";
import { ArrowLeft, ArrowUpRight, History } from "lucide-react";
import { IterationForm } from "@/components/iteration-form";
import { SampleMark, StageBadge } from "@/components/ui";
import { categoryMeta } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { requirePageUser } from "@/lib/page-auth";
import { getResolvedFeedbackForProject } from "@/server/comments";
import {
  getProjectForEdit,
  getVersionsForProject,
} from "@/server/projects";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Publish iteration",
  description:
    "Capture an immutable snapshot of the current project and link the feedback it addresses.",
};

function parseId(value: string): ObjectId | null {
  return /^[a-fA-F0-9]{24}$/.test(value) ? new ObjectId(value) : null;
}

export default async function IterateProjectPage({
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

  const [versions, feedback] = await Promise.all([
    getVersionsForProject(projectId),
    getResolvedFeedbackForProject(projectId, new ObjectId(user.id)),
  ]);

  if (project.status !== "published") {
    return (
      <div className="page">
        <div className="shell">
          <div className="error-page">
            <div>
              <div className="error-code">409 / NOT PUBLISHED</div>
              <h1 className="error-title">Publish the project first</h1>
              <p className="error-copy">
                Iterations are snapshots of published work. Publish “{project.title}
                ” from the studio, then return here to preserve the first version.
              </p>
              <div className="error-actions">
                <Link href="/studio" className="btn btn-primary">
                  Back to studio
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const nextLabel = `v${(project.versionNumber || 0) + 1}`;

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
              <span>Iterate</span>
            </div>
            <span className="eyebrow">Make the change visible</span>
            <h1 className="form-page-title">
              Publish the next <em>version.</em>
            </h1>
            <p className="form-page-sub">
              A snapshot of the current project, preserved exactly as it is now, plus
              the story of what changed and which feedback it answers.
            </p>
          </div>
          <div className="action-cluster">
            <Link href={`/studio/${project.id}/edit`} className="btn btn-secondary">
              Edit current state
            </Link>
            <Link href={`/project/${project.slug}`} className="btn btn-ghost">
              View project <ArrowUpRight size={12} />
            </Link>
          </div>
        </header>

        <div className="meta-row" style={{ marginTop: 16 }}>
          <span>{categoryMeta(project.category).label}</span>
          <span className="divider-dot" />
          <StageBadge stage={project.stage} />
          {project.currentVersionLabel ? (
            <>
              <span className="divider-dot" />
              <span>Current {project.currentVersionLabel}</span>
            </>
          ) : null}
          <span className="divider-dot" />
          <span>{versions.length} snapshots kept</span>
          {project.isSample ? <SampleMark /> : null}
        </div>

        <div className="wizard-layout">
          <aside className="wizard-rail">
            <div className="rail-subhead">Iteration history</div>
            {versions.length ? (
              <div className="version-list">
                {versions.slice(0, 8).map((version) => (
                  <Link
                    key={version.id}
                    href={`/project/${project.slug}?v=${version.id}`}
                    className="version-row"
                    style={{ gridTemplateColumns: "1fr" }}
                  >
                    <span className="version-label">{version.versionLabel}</span>
                    <span className="version-summary">{version.changeSummary}</span>
                    <span className="version-date">{formatDate(version.createdAt)}</span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="rail-manifesto">
                No snapshots yet. This will be the first published version of the
                project.
              </p>
            )}
            <div style={{ marginTop: 14 }}>
              <Link href={`/project/${project.slug}#versions`} className="text-link">
                <History size={10} /> Full history
              </Link>
            </div>
          </aside>

          <div className="wizard-main">
            <IterationForm
              projectId={project.id}
              slug={project.slug}
              title={project.title}
              currentLabel={project.currentVersionLabel}
              nextLabel={nextLabel}
              feedback={feedback}
            />
            <div style={{ marginTop: 20 }}>
              <Link href="/studio" className="text-link">
                <ArrowLeft size={11} /> Back to studio
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
