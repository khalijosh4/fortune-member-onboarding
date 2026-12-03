export default function TermsModal() {
  return (
    <div className="s-tc-modal-overlay" id="s-tc-modal" role="dialog" aria-modal="true" aria-label="Terms and Conditions">
      <div className="s-tc-modal">
        <div className="s-tc-modal-head">
          <h3>Terms &amp; Conditions</h3>
          <button type="button" className="s-tc-modal-close" id="s-tc-close" aria-label="Close">✕</button>
        </div>
        <div className="s-tc-modal-body" id="s-tc-body">
          <h4>1. Membership Eligibility</h4>
          <p>Membership is open to individuals above 18 years of age who are Kenyan citizens or legal residents. Fortune SACCO reserves the right to approve or decline any application at its sole discretion.</p>
          <h4>2. Data Protection &amp; Privacy</h4>
          <p>By submitting this application you consent to the collection, processing, and storage of your personal data in accordance with the Kenya Data Protection Act, 2019. Your data will be used solely for the purposes of providing SACCO services, regulatory compliance, and communication.</p>
          <ul>
            <li>Your National ID details will be verified via the IPRS (Integrated Population Registration System).</li>
            <li>Your phone number will be used for account communication and M-Pesa transactions.</li>
            <li>Your data will not be sold or shared with third parties except as required by law.</li>
            <li>You have the right to access, correct, or request deletion of your personal data.</li>
          </ul>
          <h4>3. Membership Fees</h4>
          <p>A non-refundable registration fee of KES 500 and an initial shares deposit of KES 200 (or more) are payable upon application. Fees are subject to review by the Board.</p>
          <h4>4. Standing Orders</h4>
          <p>Members who opt for standing orders authorise Fortune SACCO to instruct their bank or M-Pesa to make regular deductions to their savings or loan accounts. These instructions may be cancelled by giving 30 days written notice.</p>
          <h4>5. Digital Services</h4>
          <p>Internet Banking and Mobile Banking services are subject to separate Terms of Use provided upon account activation. The SACCO is not liable for losses arising from unauthorised access resulting from member negligence.</p>
          <h4>6. Business Paybill</h4>
          <p>Members who register a business paybill accept responsibility for all transactions processed through it. Fraudulent use will result in immediate suspension and legal action.</p>
          <h4>7. Nominees</h4>
          <p>Nominee details are used solely for the distribution of benefits in the event of a member's death and do not constitute a legal will. Members should ensure nominees are informed of this arrangement.</p>
          <h4>8. Governing Law</h4>
          <p>These terms are governed by the laws of Kenya. Any disputes will be resolved through the SACCO's internal dispute resolution mechanisms before referral to the Co-operative Tribunal.</p>
          <p style={{ marginTop: '1rem', fontStyle: 'italic' }}>Last updated: June 2025</p>
        </div>
        <div className="s-tc-modal-foot">
          <button type="button" className="s-btn s-btn-ghost" id="s-tc-decline">Decline</button>
          <button type="button" className="s-btn s-btn-primary" id="s-tc-accept">Accept &amp; Close</button>
        </div>
      </div>
    </div>
  );
}
