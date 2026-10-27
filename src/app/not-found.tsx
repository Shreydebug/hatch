import Link from "next/link";
import { ArrowRight, Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="page">
      <div className="shell">
        <div className="error-page">
          <div>
            <div className="error-code">404 / NOT ON THE BENCH</div>
            <h1 className="error-title">
              This page is <em>somewhere else.</em>
            </h1>
            <p className="error-copy">
              The project may have been deleted, made private, or the link may be
              wrong. The workshop is still open.
            </p>
            <div className="error-actions">
              <Link href="/explore" className="btn btn-primary">
                <Compass size={12} /> Explore the work
              </Link>
              <Link href="/" className="btn btn-secondary">
                Go home <ArrowRight size={12} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
