import type { Metadata } from "next";
import Link from "next/link";
import { Search, Users } from "lucide-react";
import { AdminNav } from "@/components/admin-nav";
import { UserModeration } from "@/components/admin-actions";
import { Avatar } from "@/components/avatar";
import { EmptyState, Pagination, SampleMark, StatusBadge } from "@/components/ui";
import { formatCount, formatDate } from "@/lib/format";
import { requirePageAdmin } from "@/lib/page-auth";
import { firstParam, searchParamsToObject, type SearchParams } from "@/lib/query";
import { listAdminUsers, listReports } from "@/server/moderation";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "People",
  description: "Review accounts, roles, and suspension status.",
  robots: { index: false, follow: false },
};

const STATUSES = [
  { value: "all", label: "All accounts" },
  { value: "active", label: "Active" },
  { value: "suspended", label: "Suspended" },
] as const;

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const admin = await requirePageAdmin("/admin/users");
  const params = await searchParams;
  const q = firstParam(params.q)?.trim().slice(0, 100) || undefined;
  const rawStatus = firstParam(params.status);
  const status = STATUSES.some((entry) => entry.value === rawStatus)
    ? (rawStatus as (typeof STATUSES)[number]["value"])
    : "all";
  const page = Math.max(1, Math.min(100, Number(firstParam(params.page) ?? 1) || 1));

  const [result, open] = await Promise.all([
    listAdminUsers({ q, status, page }),
    listReports({ status: "open", page: 1, pageSize: 1 }),
  ]);
  const current = searchParamsToObject(params);

  return (
    <div className="page">
      <div className="shell">
        <header className="admin-head">
          <div>
            <span className="eyebrow">Moderation</span>
            <h1 className="admin-title">
              The <em>people.</em>
            </h1>
            <p className="admin-sub">
              Accounts are listed newest first. Suspension revokes every active session
              immediately; restoring lets the person sign in again.
            </p>
          </div>
          <div className="meta-row">
            <Users size={12} />
            <span>{formatCount(result.total)} matching accounts</span>
          </div>
        </header>

        <div className="admin-shell">
          <AdminNav openReports={open.total} />
          <div className="admin-main">
            <form className="admin-filter-form" action="/admin/users" method="get">
              <label className="sr-only" htmlFor="user-q">
                Search accounts
              </label>
              <div className="filter-search">
                <Search size={13} className="filter-search-icon" />
                <input
                  id="user-q"
                  className="input"
                  name="q"
                  defaultValue={q ?? ""}
                  placeholder="Search name, username, or email"
                  maxLength={100}
                />
              </div>
              <label className="sr-only" htmlFor="user-status">
                Account status
              </label>
              <select
                id="user-status"
                className="select"
                name="status"
                defaultValue={status}
              >
                {STATUSES.map((entry) => (
                  <option value={entry.value} key={entry.value}>
                    {entry.label}
                  </option>
                ))}
              </select>
              <button type="submit" className="btn btn-secondary">
                Apply
              </button>
              <Link href="/admin/users" className="filter-reset">
                Reset
              </Link>
            </form>

            {result.users.length ? (
              <>
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Person</th>
                        <th>Role</th>
                        <th>Status</th>
                        <th>Work</th>
                        <th>Joined</th>
                        <th>Moderate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.users.map((person) => (
                        <tr
                          key={person.id}
                          className={person.status === "suspended" ? "admin-banned" : undefined}
                        >
                          <td>
                            <div className="admin-user-cell">
                              <Avatar name={person.displayName} size="xs" />
                              <div>
                                <div className="admin-user-name">
                                  <Link href={`/u/${person.username}`} className="inline-link">
                                    {person.displayName}
                                  </Link>{" "}
                                  {person.isSample ? <SampleMark /> : null}
                                </div>
                                <div className="admin-user-handle">
                                  @{person.username} · {person.email}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <StatusBadge
                              status={person.role === "admin" ? "published" : "draft"}
                              label={person.role}
                            />
                          </td>
                          <td>
                            <StatusBadge status={person.status} />
                          </td>
                          <td>
                            <span className="mono">
                              {formatCount(person.projectCount)} projects ·{" "}
                              {formatCount(person.followerCount)} followers
                            </span>
                          </td>
                          <td>
                            <span className="mono">{formatDate(person.createdAt)}</span>
                          </td>
                          <td>
                            <UserModeration
                              userId={person.id}
                              username={person.username}
                              role={person.role}
                              status={person.status}
                              isSelf={person.id === admin.id}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="admin-pagination">
                  <Pagination
                    page={page}
                    total={result.total}
                    pageSize={25}
                    basePath="/admin/users"
                    current={current}
                    label="accounts"
                  />
                </div>
              </>
            ) : (
              <div style={{ marginTop: 18 }}>
                <EmptyState
                  title="No accounts match"
                  description="Try a broader search or clear the status filter."
                  actions={
                    <Link href="/admin/users" className="btn btn-secondary">
                      Clear filters
                    </Link>
                  }
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
