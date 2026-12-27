import React, { useEffect, useState } from 'react';
import './HeroIntro.css';

// Module-level flag so the intro plays once per page load and does not
// replay unnecessarily when navigating back to "/" from other routes.
let hasPlayedHeroIntro = false;

export const HeroIntro: React.FC = () => {
  const [shouldAnimate] = useState<boolean>(() => !hasPlayedHeroIntro);

  useEffect(() => {
    if (!shouldAnimate) return;
    const timer = window.setTimeout(() => {
      hasPlayedHeroIntro = true;
    }, 3050);
    return () => {
      window.clearTimeout(timer);
    };
  }, [shouldAnimate]);

  return (
    <section
      className={`sl-hero${shouldAnimate ? ' sl-hero--animate' : ''}`}
      aria-label="SpaceLoop introduction"
    >
      <img
        src="/hero/hero-background.jpg"
        alt="Row of sunlit pastel buildings beneath a calm sunset sky"
        className="sl-hero-bg"
        decoding="async"
        fetchPriority="high"
      />

      <div className="sl-hero-content">
        <h1 className="sl-hero-brand">SPACELOOP</h1>
        <p className="sl-hero-tagline">
          <span className="sl-hero-tagline-part sl-hero-tagline-left">Your plans,</span>
          <span className="sl-hero-tagline-part sl-hero-tagline-right">our space.</span>
        </p>
      </div>
    </section>
  );
};

export default HeroIntro;
