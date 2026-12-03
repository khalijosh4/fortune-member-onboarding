export default function PaymentModal() {
  return (
    <div className="s-overlay" id="s-pay-modal" role="dialog" aria-modal="true" aria-label="M-Pesa payment">
      <div className="s-modal">
        <div className="s-modal-icon" aria-hidden="true">M-P</div>
        <h3>Check your phone</h3>
        <p>
          An M-Pesa payment of <strong id="s-modal-amount">KES 0</strong> has been sent to <strong id="s-modal-phone">—</strong>.
          <br /><br />Enter your PIN to complete payment.
        </p>
        <div className="s-modal-pulse" aria-label="Waiting for payment">
          <div className="s-pulse-dot"></div><div className="s-pulse-dot"></div><div className="s-pulse-dot"></div>
          <span id="s-payment-message">Waiting for confirmation…</span>
        </div>
        <div className="s-payment-timer" id="s-payment-timer">Checking payment status…</div>
        <div className="s-payment-status" id="s-payment-status"></div>
        <div className="s-payment-actions" id="s-payment-actions" style={{ display: 'none' }}>
          <button type="button" className="s-btn s-btn-primary" id="s-check-payment-btn">Check payment again</button>
          <button type="button" className="s-btn s-btn-ghost" id="s-new-stk-btn">Check before retrying payment</button>
        </div>
        <div className="s-payment-back-row">
          <button type="button" className="s-btn s-btn-back-payment" id="s-payment-back-btn">← Back to previous step</button>
        </div>
      </div>
    </div>
  );
}
