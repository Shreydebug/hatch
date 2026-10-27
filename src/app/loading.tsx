export default function Loading() {
  return (
    <>
      <div className="loading-bar" role="progressbar" aria-label="Loading page" />
      <div className="page">
        <div className="shell">
          <div style={{ padding: "clamp(48px, 8vw, 120px) 0" }}>
            <div
              style={{
                height: 9,
                width: 120,
                background: "var(--surface)",
                marginBottom: 24,
              }}
            />
            <div
              style={{
                height: "clamp(48px, 8vw, 110px)",
                width: "min(760px, 88%)",
                background: "var(--surface)",
                marginBottom: 18,
              }}
            />
            <div
              style={{
                height: 13,
                width: "min(460px, 70%)",
                background: "var(--surface)",
                marginBottom: 42,
              }}
            />
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3, 1fr)",
                gap: 18,
              }}
            >
              {[0, 1, 2].map((item) => (
                <div
                  key={item}
                  style={{
                    aspectRatio: "4 / 3",
                    background: "var(--surface)",
                    border: "1px solid var(--line)",
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
