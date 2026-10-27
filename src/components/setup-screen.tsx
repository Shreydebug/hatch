import { LogoMark } from "@/components/logo";

export function SetupScreen() {
  return (
    <div className="setup-page">
      <div className="setup-card">
        <div className="setup-top">
          <div className="brand" aria-hidden="true">
            <LogoMark className="logo-mark" />
            <span className="wordmark">HATCH</span>
          </div>
          <h1 className="setup-title">
            One connection
            <br />
            <span className="serif">before we begin.</span>
          </h1>
        </div>
        <div className="setup-body">
          <p>
            HATCH needs a MongoDB connection before it can show projects, accounts,
            or feedback. This deployment does not have <code>MONGODB_URI</code>{" "}
            configured.
          </p>
          <p>
            For local development, run <code>npm run dev</code>. It starts a
            persistent embedded MongoDB in <code>.data/dev-mongo</code>, writes a
            local environment file, and seeds sample work automatically when the
            database is empty.
          </p>
          <span className="setup-code">MONGODB_URI=mongodb+srv://…/hatch
MONGODB_DB=hatch
NEXT_PUBLIC_APP_URL=http://localhost:3000</span>
          <p className="hint" style={{ marginTop: 16 }}>
            In production, provide a MongoDB 6+ connection string and an S3-compatible
            bucket for uploads. See <code>.env.example</code> and the README for the
            complete setup.
          </p>
        </div>
      </div>
    </div>
  );
}
