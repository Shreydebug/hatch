import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { LogoMark } from "@/components/logo";
import { getSessionUser } from "@/lib/auth";
import { firstParam, type SearchParams } from "@/lib/query";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Create an account",
  description:
    "Join HATCH to share work in progress, invite considered feedback, and publish the iterations that follow.",
};

function safeNext(value: string | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/";
  if (value.includes("\\") || value.includes("\n") || value.includes("\r")) return "/";
  return value;
}

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const nextPath = safeNext(firstParam(params.next));
  const user = await getSessionUser();
  if (user) redirect(nextPath);

  return (
    <div className="auth-page">
      <div className="auth-main">
        <AuthForm
          mode="signup"
          nextPath={nextPath}
          showDemo={process.env.NODE_ENV !== "production"}
        />
      </div>
      <aside className="auth-art" aria-hidden="true">
        <div className="auth-art-mark">
          <LogoMark size={24} />
          <span>HATCH / Open call</span>
        </div>
        <p className="auth-quote">
          Bring the sketch. Bring the <em>question.</em> Leave with a next version.
        </p>
        <div className="auth-art-foot">
          <span>Build. Share. Evolve.</span>
          <span>Est. 2026</span>
        </div>
      </aside>
    </div>
  );
}
