"use client";

import { useEffect, useState } from "react";
import {
  registerServiceWorker,
  requestNotificationPermission,
  getNotificationPermission,
  startNotificationChecker,
  listenForSnoozeMessages,
} from "@/lib/notifications";

export default function NotificationSetup() {
  const [permission, setPermission] = useState<string>("default");
  const [showBanner, setShowBanner] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [showInstall, setShowInstall] = useState(false);

  useEffect(() => {
    registerServiceWorker();
    const perm = getNotificationPermission();
    setPermission(perm);

    if (perm === "granted") {
      startNotificationChecker();
    } else if (perm === "default") {
      const timer = setTimeout(() => setShowBanner(true), 3000);
      return () => clearTimeout(timer);
    }

    const cleanup = listenForSnoozeMessages(() => {
      window.dispatchEvent(new Event("poolcrm-refresh"));
    });

    return cleanup;
  }, []);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e);
      setShowInstall(true);
    };
    window.addEventListener("beforeinstallprompt", handler as EventListener);
    return () => window.removeEventListener("beforeinstallprompt", handler as EventListener);
  }, []);

  async function handleEnableNotifications() {
    const granted = await requestNotificationPermission();
    setPermission(granted ? "granted" : "denied");
    setShowBanner(false);
    if (granted) {
      startNotificationChecker();
    }
  }

  async function handleInstall() {
    if (!installPrompt) return;
    installPrompt.prompt();
    const result = await installPrompt.userChoice;
    if (result.outcome === "accepted") {
      setShowInstall(false);
      setInstallPrompt(null);
    }
  }

  return (
    <>
      {/* Notification permission banner */}
      {showBanner && permission === "default" && (
        <div className="fixed top-0 left-0 right-0 z-50 bg-gradient-to-r from-brand-600 to-pool-700 text-white px-4 py-3 shadow-lg animate-slide-down">
          <div className="flex items-center gap-3 max-w-lg mx-auto">
            <span className="text-xl">&#128276;</span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold">Activer les notifications</p>
              <p className="text-xs text-brand-100">
                Recevez vos rappels de relances, RDV et tâches
              </p>
            </div>
            <button
              onClick={handleEnableNotifications}
              className="shrink-0 rounded-xl bg-white text-brand-600 px-3 py-1.5 text-sm font-semibold hover:bg-brand-50 transition-colors"
            >
              Activer
            </button>
            <button
              onClick={() => setShowBanner(false)}
              className="shrink-0 text-brand-200 hover:text-white text-lg"
            >
              &#10005;
            </button>
          </div>
        </div>
      )}

      {/* PWA install banner */}
      {showInstall && installPrompt && (
        <div className="fixed bottom-20 left-4 right-4 z-50 card p-4 shadow-xl border-brand-200 animate-slide-up">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-100 to-pool-100">
              <svg className="h-5 w-5 text-brand-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 17.5c2-2 4-2 6 0s4 2 6 0 4-2 6 0" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 13c2-2 4-2 6 0s4 2 6 0 4-2 6 0" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 8.5c2-2 4-2 6 0s4 2 6 0 4-2 6 0" />
              </svg>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-gray-900">Installer PoolCRM</p>
              <p className="text-xs text-gray-400">
                Ajoutez l&apos;app sur votre écran d&apos;accueil
              </p>
            </div>
            <button
              onClick={handleInstall}
              className="btn-primary text-sm shrink-0"
            >
              Installer
            </button>
            <button
              onClick={() => setShowInstall(false)}
              className="btn-ghost text-sm shrink-0"
            >
              &#10005;
            </button>
          </div>
        </div>
      )}
    </>
  );
}
