import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";

import { getPushKey, savePushDevice, removePushDevice, testPush } from "@/lib/push.functions";

type Status = "unsupported" | "needs-install" | "prompt" | "blocked" | "on";

function base64ToUint8Array(base64: string) {
  const padded = base64.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob(padded);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) out[i] = raw.charCodeAt(i);
  return out;
}

function keyToBase64(key: ArrayBuffer | null) {
  if (!key) return "";
  const bytes = new Uint8Array(key);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/**
 * Lock-screen alerts. On iPhone, Apple only allows web push once the app has
 * been added to the Home Screen, so we detect that and say so instead of
 * silently failing.
 */
export function usePushAlerts() {
  const [status, setStatus] = useState<Status>("unsupported");
  const [busy, setBusy] = useState(false);
  const readKey = useServerFn(getPushKey);
  const saveDevice = useServerFn(savePushDevice);
  const dropDevice = useServerFn(removePushDevice);
  const sendTest = useServerFn(testPush);

  const refresh = useCallback(async () => {
    if (typeof window === "undefined") return;
    const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
    if (!supported) {
      const iOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
      const standalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        (window.navigator as unknown as { standalone?: boolean }).standalone === true;
      setStatus(iOS && !standalone ? "needs-install" : "unsupported");
      return;
    }
    if (Notification.permission === "denied") {
      setStatus("blocked");
      return;
    }
    const registration = await navigator.serviceWorker.getRegistration("/sw.js");
    const existing = registration ? await registration.pushManager.getSubscription() : null;
    setStatus(existing && Notification.permission === "granted" ? "on" : "prompt");
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const enable = useCallback(async () => {
    setBusy(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus(permission === "denied" ? "blocked" : "prompt");
        return { ok: false, reason: "Alerts weren't allowed on this device." };
      }
      const registration = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      const { publicKey } = await readKey({});
      if (!publicKey) return { ok: false, reason: "Push isn't set up on the server yet." };
      const existing = await registration.pushManager.getSubscription();
      const subscription =
        existing ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: base64ToUint8Array(publicKey),
        }));
      await saveDevice({
        data: {
          endpoint: subscription.endpoint,
          p256dh: keyToBase64(subscription.getKey("p256dh")),
          auth: keyToBase64(subscription.getKey("auth")),
          userAgent: navigator.userAgent,
        },
      });
      setStatus("on");
      return { ok: true };
    } catch (error) {
      return { ok: false, reason: error instanceof Error ? error.message : "Couldn't turn alerts on." };
    } finally {
      setBusy(false);
    }
  }, [readKey, saveDevice]);

  const disable = useCallback(async () => {
    setBusy(true);
    try {
      const registration = await navigator.serviceWorker.getRegistration("/sw.js");
      const subscription = registration ? await registration.pushManager.getSubscription() : null;
      if (subscription) {
        await dropDevice({ data: { endpoint: subscription.endpoint } });
        await subscription.unsubscribe();
      }
      setStatus("prompt");
    } finally {
      setBusy(false);
    }
  }, [dropDevice]);

  const test = useCallback(async () => {
    const result = await sendTest({});
    return result.sent;
  }, [sendTest]);

  return { status, busy, enable, disable, test, refresh };
}
