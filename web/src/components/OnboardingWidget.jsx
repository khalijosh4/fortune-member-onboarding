import Header from './Header.jsx';
import Stepper from './Stepper.jsx';
import Card from './Card.jsx';
import Footer from './Footer.jsx';
import Toasts from './Toasts.jsx';
import SessionModals from './SessionModals.jsx';
import PaymentModal from './PaymentModal.jsx';
import TermsModal from './TermsModal.jsx';

export default function OnboardingWidget() {
  return (
    <div id="sacco-root">
      <Header />
      <main className="s-main" role="main">
        <Stepper />
        <Card />
      </main>
      <Footer />
      <Toasts />
      <SessionModals />
      <PaymentModal />
      <TermsModal />
    </div>
  );
}
