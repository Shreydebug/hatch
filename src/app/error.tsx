"use client";

import Link from "next/link";
import { ArrowRight, RotateCcw } from "lucide-react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="page">
      <div className="shell">
        <div className="error-page">
          <div>
            <div className="error-code">500 / SOMETHING BROKE</div>
            <h1 className="error-title">The bench is a mess</h1>
            <p className="error-copy">
              A server-side error interrupted this page. Nothing you wrote was lost if
              it was already saved. Try again; if it keeps happening, the operator can
              check the server log.
            </p>
            {error.digest ? (
              <p className="error-copy">
                <span className="mono">Reference: {error.digest}</span>
              </p>
            ) : null}
            <div className="error-actions">
              <button type="button" className="btn btn-primary" onClick={reset}>
                <RotateCcw size={12} /> Try again
              </button>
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
