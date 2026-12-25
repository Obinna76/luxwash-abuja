"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Download, Plus, Share, X } from "lucide-react";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

// The device never changes while the page is open, so there is nothing to subscribe to.
const subscribe = () => () => {};

/** True on an iPhone or iPad that hasn't opened the site from the Home Screen. */
function needsIosSteps() {
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return ios && !standalone;
}

/**
 * Shows an "Install app" button. On browsers that allow a one-tap install (Chrome, Edge, Android),
 * it runs the install prompt. On iPhone and iPad, which have no install prompt, it explains how to
 * add the site to the Home Screen. Hidden everywhere else, and once the app is already installed.
 */
export function InstallButton({
  className = "whitespace-nowrap inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-brand-900/70 transition hover:bg-brand-50 hover:text-brand-900",
}: {
  className?: string;
}) {
  const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null);
  // False on the server and during hydration, so both render the same thing.
  const isIos = useSyncExternalStore(subscribe, needsIosSteps, () => false);
  const [showSteps, setShowSteps] = useState(false);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as InstallPromptEvent);
    };
    const onInstalled = () => setPrompt(null);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!prompt && !isIos) return null;

  const install = async () => {
    if (!prompt) return;
    await prompt.prompt();
    const { outcome } = await prompt.userChoice;
    if (outcome === "accepted") setPrompt(null);
  };

  return (
    <>
      <button
        type="button"
        onClick={prompt ? install : () => setShowSteps(true)}
        aria-label="Install app"
        className={className}
      >
        <Download size={16} /> <span className="hidden sm:inline">Install app</span>
      </button>

      {showSteps && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-steps-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-brand-900/40 p-4 sm:items-center"
          onClick={() => setShowSteps(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <h2 id="install-steps-title" className="text-lg font-bold text-brand-900">
                Install Lux-Wash on your iPhone
              </h2>
              <button
                type="button"
                onClick={() => setShowSteps(false)}
                aria-label="Close"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-brand-900/60 hover:bg-brand-50"
              >
                <X size={18} />
              </button>
            </div>
            <p className="mt-2 text-sm text-brand-900/70">
              Add Lux-Wash to your Home Screen for quick access. This works in Safari only.
            </p>
            <ol className="mt-4 space-y-4 text-sm text-brand-900">
              <li className="flex gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-50 font-bold text-brand-900">1</span>
                <span>
                  Tap the <Share size={14} className="inline align-[-2px]" aria-label="Share" /> <strong>Share</strong> button at the bottom of Safari.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-50 font-bold text-brand-900">2</span>
                <span>
                  Scroll down and tap <Plus size={14} className="inline align-[-2px]" aria-label="Add" /> <strong>Add to Home Screen</strong>.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-50 font-bold text-brand-900">3</span>
                <span>Tap <strong>Add</strong> in the top-right corner. The Lux-Wash icon will appear on your Home Screen.</span>
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setShowSteps(false)}
              className="whitespace-nowrap mt-6 w-full rounded-xl bg-brand-900 py-2 text-xs font-semibold text-white"
            >
              Got it
            </button>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
