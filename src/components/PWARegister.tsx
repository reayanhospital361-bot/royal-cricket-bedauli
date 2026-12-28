"use client";

import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { getMessaging, getToken, isSupported } from "firebase/messaging";
import app from "@/lib/firebase";

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const VAPID_KEY = "BBtJn29xg0N99zQoGN35Vx7g0mPcXIi_aQSr_GfXSLQ1mMaWE0wEmlaxpuZ_8WUsME6F4EXX4DxGJ17AOfe6OiI";

function PWARegisterInner() {
  const pathname = usePathname();
  const isAdminRoute = Boolean(pathname === "/admin" || pathname?.startsWith("/admin/"));
  useEffect(() => {
    document.body.classList.toggle("is-admin-route", isAdminRoute);
    return () => {
      document.body.classList.remove("is-admin-route");
    };
  }, [isAdminRoute]);

  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(console.error);
      navigator.serviceWorker.register("/firebase-messaging-sw.js", { scope: "/firebase-cloud-messaging-push-scope" }).catch(console.error);
    }
    const handleInstall = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handleInstall);
    return () => window.removeEventListener("beforeinstallprompt", handleInstall);
  }, []);

  async function enableNotifications() {
    let stage = "Starting";
    try {
      if (!("Notification" in window) || !(await isSupported())) {
        setNotice("Push notifications are not supported in this browser.");
        return;
      }
      stage = "Notification permission";
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setNotice("Notification permission was not granted.");
        return;
      }
      stage = "Firebase service worker";
      const registration = await navigator.serviceWorker.register("/firebase-messaging-sw.js", { scope: "/firebase-cloud-messaging-push-scope" });
      stage = "Firebase messaging";
      const messaging = getMessaging(app);
      stage = "Creating FCM token";
      const token = await getToken(messaging, { vapidKey: VAPID_KEY, serviceWorkerRegistration: registration });
      if (!token) throw new Error("Could not create notification token.");
      stage = "Saving subscription";
      const response = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token })
      });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.error || `Subscription failed (${response.status})`);
      }
      setNotice("Royal Cricket alerts enabled successfully!");
    } catch (error) {
      console.error(error);
      setNotice(stage + ": " + String(error));
    }
  }

  async function installApp() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  }

  if (isAdminRoute) return null;
  return (
    <>
      <div className="fixed bottom-20 right-3 z-50 flex max-w-[calc(100vw-24px)] flex-col items-end gap-2">
        <button onClick={enableNotifications}
          className="rounded-full bg-[#007a5e] px-5 py-3 text-sm font-bold text-white shadow-xl">
          Enable Cricket Alerts
        </button>
        {installPrompt && <button onClick={installApp}
          className="rounded-full bg-[#009270] px-5 py-3 text-sm font-bold text-white shadow-xl">
          Install Royal Cricket App
        </button>}
        {notice && <p role="status" className="max-w-xs rounded-lg bg-white p-3 text-xs font-semibold text-gray-800 shadow-lg">{notice}</p>}
      </div>
    </>
  );
}

export default function PWARegister() {
  return (
    <Suspense fallback={null}>
      <PWARegisterInner />
    </Suspense>
  );
}
