import { useRef } from 'react';
import { ApplicationForm } from './components/ApplicationForm';
import { BenefitsAndEligibility } from './components/BenefitsAndEligibility';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { Hero } from './components/Hero';

export default function App() {
  const fullNameInputRef = useRef<HTMLInputElement | null>(null);

  const scrollToApplicationForm = () => {
    const section = document.getElementById('application-form');
    if (section) {
      section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    window.setTimeout(() => {
      fullNameInputRef.current?.focus({ preventScroll: true });
    }, 350);
  };

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <Header onApplyClick={scrollToApplicationForm} />
      <main className="flex-1">
        <Hero onApplyClick={scrollToApplicationForm} />
        <BenefitsAndEligibility />
        <ApplicationForm fullNameInputRef={fullNameInputRef} />
      </main>
      <Footer />
    </div>
  );
}
