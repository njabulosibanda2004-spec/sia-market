"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Download, X } from "lucide-react";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

type InstallPlatform = "ios" | "desktop-chromium" | "other";

function getInstallPlatform(): InstallPlatform {
  const userAgent = navigator.userAgent;
  const isAppleMobile =
    /iPhone|iPad|iPod/i.test(userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (isAppleMobile) return "ios";

  const isDesktop = !/Android|iPhone|iPad|iPod/i.test(userAgent);
  if (isDesktop && /Chrome|Edg/i.test(userAgent)) return "desktop-chromium";
  return "other";
}

function subscribeToInstallPlatform(): () => void {
  return () => {};
}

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

export default function InstallAppButton({ appName }: { appName: string }) {
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [appInstalled, setAppInstalled] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [error, setError] = useState("");
  const isStandalone = useSyncExternalStore(
    subscribeToStandaloneMode,
    isAppInStandaloneMode,
    () => false,
  );
  const installPlatform = useSyncExternalStore(
    subscribeToInstallPlatform,
    getInstallPlatform,
    () => "other",
  );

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
        setShowInstructions(true);
      }
    } catch (installError) {
      console.error(`Could not open the ${appName} installation prompt.`, installError);
      setInstallPrompt(null);
      setError("The install prompt could not be opened. Use your browser's install option.");
      setShowInstructions(true);
    }
  }

  if (isStandalone || appInstalled) {
    return (
      <button className="pwa-install-button installed" disabled type="button">
        <Download size={18} aria-hidden="true" />
        <span>App Installed ✓</span>
      </button>
    );
  }

  return (
    <>
      <button className="pwa-install-button" onClick={installApp} type="button">
        <Download size={19} aria-hidden="true" />
        <span>
          {installPrompt
            ? `Install ${appName}`
            : installPlatform === "ios"
              ? "Tap Share > Add to Home Screen"
              : installPlatform === "desktop-chromium"
                ? "Click Install icon in address bar > Install"
                : `Install ${appName}`}
        </span>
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
        <div className="pwa-install-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setShowInstructions(false);
        }}>
          <section className="pwa-install-dialog" role="dialog" aria-modal="true" aria-labelledby="pwa-install-title">
            <div className="pwa-install-dialog-heading">
              <div><span className="pwa-install-dialog-icon"><Download size={19} /></span><h2 id="pwa-install-title">Install {appName}</h2></div>
              <button type="button" onClick={() => setShowInstructions(false)} aria-label="Close install instructions"><X size={19} /></button>
            </div>
            <div className="pwa-install-platform">
              <strong>iPhone or iPad · Safari</strong>
              <ol><li>Tap <strong>Share</strong>.</li><li>Choose <strong>Add to Home Screen</strong>, then tap Add.</li></ol>
            </div>
            <div className="pwa-install-platform">
              <strong>Android · Chrome</strong>
              <ol><li>Open the browser menu.</li><li>Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li></ol>
            </div>
            <div className="pwa-install-platform">
              <strong>Laptop · Chrome or Edge</strong>
              <ol><li>Click the <strong>Install</strong> icon in the address bar.</li><li>Choose <strong>Install {appName}</strong>.</li></ol>
            </div>
            <button className="pwa-install-close" type="button" onClick={() => setShowInstructions(false)}>Got it</button>
          </section>
        </div>
      )}
    </>
  );
}
