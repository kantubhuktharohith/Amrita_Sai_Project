import { useState } from "react";
import { Cookie, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCookieConsent, setCookieConsent } from "@/lib/cookies";

export default function CookieBanner() {
  const [visible, setVisible] = useState(() => !getCookieConsent());

  if (!visible) return null;

  const handleAccept = () => {
    setCookieConsent({ essential: true, preferences: true });
    setVisible(false);
  };

  const handleReject = () => {
    setCookieConsent({ essential: true, preferences: false });
    setVisible(false);
  };

  return (
    <div
      role="dialog"
      aria-label="Cookie preferences"
      className="fixed bottom-16 md:bottom-4 left-4 right-4 md:left-auto md:right-4 md:max-w-md z-50 rounded-xl border border-border bg-card/95 backdrop-blur-md p-4 shadow-xl text-card-foreground"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 font-semibold text-sm">
          <Cookie className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
          <span>We use cookies</span>
        </div>
        <button
          type="button"
          onClick={handleReject}
          aria-label="Dismiss cookie banner"
          className="text-muted-foreground hover:text-foreground transition-colors"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <p className="mt-1.5 text-xs text-muted-foreground leading-relaxed">
        We use essential HttpOnly cookies to keep your study session signed in securely, plus optional preference cookies to remember your theme and layout.
      </p>

      <div className="mt-3 flex items-center justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 text-xs"
          onClick={handleReject}
        >
          Reject
        </Button>
        <Button
          type="button"
          size="sm"
          className="h-8 text-xs"
          onClick={handleAccept}
        >
          Accept
        </Button>
      </div>
    </div>
  );
}
