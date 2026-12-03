export default function SessionModals() {
  return (
    <>
      <div className="s-session-expired" id="s-session-expired" role="dialog" aria-modal="true">
        <div className="s-session-expired-card">
          <div className="s-session-expired-icon">⏱</div>
          <h3 id="s-session-expired-title">Session ended</h3>
          <p id="s-session-expired-message">Your registration session has ended. Start a new application to continue.</p>
          <button type="button" className="s-btn s-btn-primary" id="s-session-new-btn">Start new application</button>
        </div>
      </div>
      <div className="s-session-expired" id="s-session-warning" role="dialog" aria-modal="true">
        <div className="s-session-expired-card">
          <div className="s-session-expired-icon">⏱</div>
          <h3 id="s-session-warning-title">Are you still there?</h3>
          <p id="s-session-warning-message">Your registration session will expire soon because of inactivity.</p>
          <button type="button" className="s-btn s-btn-primary" id="s-session-continue-btn">Continue application</button>
        </div>
      </div>
    </>
  );
}
