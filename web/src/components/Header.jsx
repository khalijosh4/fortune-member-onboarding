export default function Header() {
  return (
    <header className="s-header" role="banner">
      <div className="s-header-inner">
        <a className="s-brand" href="#" aria-label="Fortune SACCO">
          <img
            src="/fortune_logo_main.png"
            alt="Fortune SACCO Logo"
            style={{ height: '46px', width: 'auto', maxWidth: '200px', objectFit: 'contain', display: 'block' }}
          />
        </a>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div className="s-ref-pill" id="s-ref-display" aria-label="Application reference">—</div>
          <button type="button" className="s-btn s-btn-ghost" id="s-home-btn" style={{ color: '#fff', borderColor: 'rgba(255,255,255,.35)', background: 'rgba(255,255,255,.08)', padding: '.45rem .8rem', fontSize: '.78rem' }}>Home / Start over</button>
        </div>
      </div>
    </header>
  );
}
