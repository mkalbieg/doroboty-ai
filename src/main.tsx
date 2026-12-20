import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./features/prototype/app";
import { ErrorBoundary } from "./components/error-boundary";
import "./app/globals.css";
import posthog from "posthog-js";
import { PostHogProvider } from "@posthog/react";

// Read the project token without a fallback. When it is missing, leave the SDK
// uninitialized and skip the provider rather than init with a placeholder key.
const posthogToken = import.meta.env.VITE_POSTHOG_PROJECT_TOKEN?.trim();

if (posthogToken) {
  posthog.init(posthogToken, {
    api_host: import.meta.env.VITE_POSTHOG_HOST,
    defaults: "2026-08-30",
    // Privacy: no session replay and no automatic exception capture, so private
    // free text and error messages never leave the browser.
    disable_session_recording: true,
    capture_exceptions: false,
  });
} else if (import.meta.env.DEV) {
  console.error(
    "VITE_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once VITE_POSTHOG_PROJECT_TOKEN is configured",
  );
}

const app = (
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {posthogToken ? <PostHogProvider client={posthog}>{app}</PostHogProvider> : app}
  </StrictMode>,
);
