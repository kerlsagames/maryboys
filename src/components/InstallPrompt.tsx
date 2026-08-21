import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { X, Share, Download } from "lucide-react";
import logo from "@/assets/maryboys-logo.png.asset.json";

const DISMISS_KEY = "maryboys-install-dismissed";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

export function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    // Only run in the browser.
    if (typeof window === "undefined") return;

    // Check if already running as installed app.
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      ("standalone" in window.navigator && window.navigator.standalone === true);
    if (isStandalone) return;

    // Check if the user has previously dismissed the prompt.
    try {
      if (localStorage.getItem(DISMISS_KEY) === "true") return;
    } catch {
      // localStorage unavailable (e.g. private mode) — ignore.
    }

    // Detect iOS Safari (manual install required).
    const ua = window.navigator.userAgent.toLowerCase();
    const isIOSDevice = /iphone|ipad|ipod/.test(ua);
    setIsIOS(isIOSDevice);

    // Capture the native install prompt on Android/Chrome.
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setIsVisible(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    // For iOS, show the manual instructions banner.
    if (isIOSDevice) {
      setIsVisible(true);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      dismiss();
    }
    setDeferredPrompt(null);
  };

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, "true");
    } catch {
      // ignore
    }
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-card p-4 shadow-lg">
      <div className="mx-auto flex max-w-md items-center gap-4">
        <img
          src={logo.url}
          alt="Maryboys"
          className="h-12 w-12 shrink-0 rounded-lg object-contain"
        />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-card-foreground">Install Maryboys</p>
          <p className="text-xs text-muted-foreground">
            {isIOS ? (
              <span className="inline-flex items-center gap-1">
                Tap <Share className="inline h-3 w-3" /> then <strong>Add to Home Screen</strong>
              </span>
            ) : deferredPrompt ? (
              "Add this app to your home screen for quick access."
            ) : (
              "Open your browser menu and choose Add to Home Screen."
            )}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {deferredPrompt && !isIOS && (
            <Button onClick={handleInstall} size="sm" className="gap-1">
              <Download className="h-4 w-4" />
              Install
            </Button>
          )}
          <Button
            onClick={dismiss}
            size="icon"
            variant="ghost"
            aria-label="Dismiss install prompt"
            className="h-8 w-8"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
