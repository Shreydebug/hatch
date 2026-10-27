import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { LogoMark } from "@/components/logo";
import { getSessionUser } from "@/lib/auth";
import { firstParam, type SearchParams } from "@/lib/query";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Return to your studio, saved work, and the people you follow on HATCH.",
};

function safeNext(value: string | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/";
  if (value.includes("\\") || value.includes("\n") || value.includes("\r")) return "/";
  return value;
}

export default async function LoginPage({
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
          mode="login"
          nextPath={nextPath}
          showDemo={process.env.NODE_ENV !== "production"}
        />
      </div>
      <aside className="auth-art" aria-hidden="true">
        <div className="auth-art-mark">
          <LogoMark size={24} />
          <span>HATCH / Members entrance</span>
        </div>
        <p className="auth-quote">
          The work is never <em>finished.</em> That was always the invitation.
        </p>
        <div className="auth-art-foot">
          <span>Build. Share. Evolve.</span>
          <span>Est. 2026</span>
        </div>
      </aside>
    </div>
  );
}
