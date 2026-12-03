import { useEffect } from 'react';
import OnboardingWidget from './components/OnboardingWidget.jsx';

export default function App() {
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const engine = await import('./onboardingEngine.js');
      if (!cancelled) engine.App.init();
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return <OnboardingWidget />;
}
