export default function Card() {
  return (
    <div className="s-card" role="region" aria-live="polite" aria-label="Onboarding form">
      <div className="s-card-top" id="s-card-top">
        <div className="s-step-eyebrow" id="s-eyebrow">Step 1 of 10</div>
        <h1 className="s-card-title" id="s-title">Loading…</h1>
      </div>
      <div className="s-card-body" id="s-body"></div>
      <div className="s-actions">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button type="button" className="s-btn s-btn-ghost" id="s-draft-btn">Save draft</button>
          <span className="s-draft-saved" id="s-draft-msg" aria-live="polite">Saved ✓</span>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="s-btn s-btn-ghost" id="s-back-btn" style={{ display: 'none' }}>← Back</button>
          <button type="button" className="s-btn s-btn-primary" id="s-next-btn">Continue →</button>
        </div>
      </div>
    </div>
  );
}
