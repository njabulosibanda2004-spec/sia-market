"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Download, X } from "lucide-react";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

function isAppInStandaloneMode(): boolean {
  const isStandalone = window.matchMedia("(display-mode: standalone)").matches;
  const isIosStandalone =
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return isStandalone || isIosStandalone;
}

function subscribeToStandaloneMode(onChange: () => void): () => void {
  const mediaQuery = window.matchMedia("(display-mode: standalone)");
  mediaQuery.addEventListener("change", onChange);
  return () => mediaQuery.removeEventListener("change", onChange);
}

export default function InstallAppButton() {
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [appInstalled, setAppInstalled] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [error, setError] = useState("");
  const isStandalone = useSyncExternalStore(
    subscribeToStandaloneMode,
    isAppInStandaloneMode,
    () => false,
  );
  const isInstalled = isStandalone || appInstalled;

  useEffect(() => {
    function handleInstallPrompt(event: Event) {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    }

    function handleAppInstalled() {
      setAppInstalled(true);
      setInstallPrompt(null);
      setShowInstructions(false);
    }

    window.addEventListener("beforeinstallprompt", handleInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  async function installApp() {
    setError("");
    if (!installPrompt) {
      setShowInstructions(true);
      return;
    }

    try {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      setInstallPrompt(null);
      if (choice.outcome === "accepted") {
        setAppInstalled(true);
      } else {
        setError("Installation was cancelled. You can install SIA MARKET later.");
      }
    } catch {
      setInstallPrompt(null);
      setError("The install prompt could not be opened. Use your browser menu to install.");
      setShowInstructions(true);
    }
  }

  if (isInstalled) {
    return null;
  }

  return (
    <>
      <button
        className="pwa-install-button"
        type="button"
        onClick={installApp}
        aria-haspopup={installPrompt ? undefined : "dialog"}
      >
        <Download size={17} aria-hidden="true" />
        <span>Install app</span>
      </button>
      {error && (
        <p className="pwa-install-error" role="status">
          {error}
          <button type="button" onClick={() => setError("")} aria-label="Dismiss install message">
            <X size={14} />
          </button>
        </p>
      )}
      {showInstructions && (
        <div
          className="pwa-install-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowInstructions(false);
            }
          }}
        >
          <section
            className="pwa-install-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-install-title"
          >
            <div className="pwa-install-dialog-heading">
              <div>
                <span className="pwa-install-dialog-icon"><Download size={19} /></span>
                <h2 id="pwa-install-title">Install SIA MARKET</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowInstructions(false)}
                aria-label="Close install instructions"
              >
                <X size={19} />
              </button>
            </div>
            <p className="pwa-install-description">
              Add SIA MARKET to your device for quick access to shopping, housing, business,
              driver, and admin areas.
            </p>
            <div className="pwa-install-platform">
              <strong>iPhone or iPad</strong>
              <ol>
                <li>Open this page in Safari and tap Share.</li>
                <li>Choose <strong>Add to Home Screen</strong>, then tap Add.</li>
              </ol>
            </div>
            <div className="pwa-install-platform">
              <strong>Android phone or tablet</strong>
              <ol>
                <li>Open this page in Chrome and open the browser menu.</li>
                <li>Choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li>
              </ol>
            </div>
            <div className="pwa-install-platform">
              <strong>Windows, Mac, or Linux computer</strong>
              <ol>
                <li>Open this page in Chrome or Microsoft Edge.</li>
                <li>Use the address-bar install icon or choose <strong>Install SIA MARKET</strong> in the browser menu.</li>
              </ol>
            </div>
            <button
              className="pwa-install-close"
              type="button"
              onClick={() => setShowInstructions(false)}
            >
              Got it
            </button>
          </section>
        </div>
      )}
    </>
  );
}
