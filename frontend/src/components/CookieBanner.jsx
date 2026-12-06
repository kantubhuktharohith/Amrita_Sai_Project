import { useState } from "react";
import { Cookie, Settings2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCookieConsent, setCookieConsent } from "@/lib/cookies";

export default function CookieBanner() {
  const [visible, setVisible] = useState(() => !getCookieConsent());
  const [showDetails, setShowDetails] = useState(false);
  const [preferencesEnabled, setPreferencesEnabled] = useState(true);

  if (!visible) return null;

  const handleAcceptAll = () => {
    setCookieConsent({ essential: true, preferences: true });
    setVisible(false);
  };

  const handleEssentialOnly = () => {
    setCookieConsent({ essential: true, preferences: false });
    setVisible(false);
  };

  const handleSaveCustom = () => {
    setCookieConsent({ essential: true, preferences: preferencesEnabled });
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
          <Cookie className="h-4 w-4 text-primary shrink-0" />
          <span>We use cookies</span>
        </div>
        <button
          type="button"
          onClick={handleEssentialOnly}
          aria-label="Dismiss cookie banner"
          className="text-muted-foreground hover:text-foreground transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <p className="mt-1.5 text-xs text-muted-foreground leading-relaxed">
        We use essential HttpOnly cookies to keep your study session signed in securely, plus optional preference cookies to remember your theme and layout.
      </p>

      {showDetails && (
        <div className="mt-3 space-y-2 rounded-lg border border-border bg-muted/40 p-2.5 text-xs">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-foreground">Essential Cookies</p>
              <p className="text-muted-foreground">Authentication &amp; security</p>
            </div>
            <span className="text-[11px] font-medium text-primary">Always on</span>
          </div>
          <label className="flex items-center justify-between cursor-pointer pt-1 border-t border-border/60">
            <div>
              <p className="font-medium text-foreground">Preference Cookies</p>
              <p className="text-muted-foreground">Theme, sidebar &amp; UI settings</p>
            </div>
            <input
              type="checkbox"
              checked={preferencesEnabled}
              onChange={(e) => setPreferencesEnabled(e.target.checked)}
              className="h-4 w-4 accent-primary rounded"
            />
          </label>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 text-xs"
          onClick={() => setShowDetails((prev) => !prev)}
        >
          <Settings2 className="h-3.5 w-3.5 mr-1" />
          {showDetails ? "Hide" : "Customize"}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 text-xs"
          onClick={handleEssentialOnly}
        >
          Essential Only
        </Button>
        <Button
          type="button"
          size="sm"
          className="h-8 text-xs"
          onClick={showDetails ? handleSaveCustom : handleAcceptAll}
        >
          {showDetails ? "Save Preferences" : "Accept All"}
        </Button>
      </div>
    </div>
  );
}
