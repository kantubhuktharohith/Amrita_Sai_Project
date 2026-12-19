import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

// Automatically reload when a new Service Worker takes control after a deploy
// or when a lazy-loaded chunk from an older build is no longer available.
if ("serviceWorker" in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  let refreshing = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadController || refreshing) return;
    refreshing = true;
    window.location.reload();
  });
}

window.addEventListener("vite:preloadError", () => {
  window.location.reload();
});

createRoot(document.getElementById("root")).render(<App />);
