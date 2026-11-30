"use client";

import { useEffect, useState } from "react";
import { BulbIcon } from "./Icons";

interface WelcomeBannerProps {
  showWelcome: boolean | null;
  setShowFullInstructions: (show: boolean) => void;
  showFullInstructions: boolean;
  onDismiss: () => void;
}

export default function WelcomeBanner({
  showWelcome,
  setShowFullInstructions,
  showFullInstructions,
  onDismiss,
}: WelcomeBannerProps) {
  useEffect(() => {
    if (showWelcome === null) return;
    const dismissed = localStorage.getItem("cardpin:welcome_dismissed");
    if (dismissed) {
      setShowFullInstructions(false);
    }
  }, [showWelcome, setShowFullInstructions]);

  if (showWelcome !== true) return null;

  return (
    <section className="welcome-banner">
      <div className="welcome-banner-summary">
        <div className="welcome-banner-left">
          <span className="welcome-icon"><BulbIcon /></span>
          <span>
            Add your cards, enter a purchase, see which one to use
          </span>
          <button
            type="button"
            className="learn-more-btn"
            onClick={() => setShowFullInstructions(!showFullInstructions)}
          >
            {showFullInstructions ? "Hide details" : "How it works"}
          </button>
        </div>
        <button
          type="button"
          className="dismiss-btn"
          onClick={onDismiss}
          aria-label="Dismiss guide"
        >
          &times;
        </button>
      </div>

      {showFullInstructions && (
        <div className="welcome-banner-details">
          <div className="welcome-details-grid">
            <div>
              <h3>1. Set the purchase</h3>
              <p>
                Choose the cards you own, then enter the merchant or category, the amount and the currency.
              </p>
            </div>
            <div>
              <h3>2. See the best card</h3>
              <p>
                CardPin shows which card to tap, the net return after fees, and why it won.
              </p>
            </div>
            <div>
              <h3>3. Find a better card</h3>
              <p>
                If a card you don&apos;t own would return more, it shows the difference.
              </p>
            </div>
            <div>
              <h3>Community data</h3>
              <p>
                Rewards are community sourced. Anything unverified is left out, not guessed. Check terms with your issuer.
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
