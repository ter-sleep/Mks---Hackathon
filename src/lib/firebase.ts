import { getApps, initializeApp } from "firebase/app";
import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
} from "firebase/app-check";

let appCheckInitialized = false;

export function isFirebaseConfigured(): boolean {
  const { VITE_FIREBASE_API_KEY, VITE_FIREBASE_AUTH_DOMAIN,
    VITE_FIREBASE_PROJECT_ID, VITE_FIREBASE_APP_ID } = import.meta.env;
  return Boolean(VITE_FIREBASE_API_KEY && VITE_FIREBASE_AUTH_DOMAIN &&
    VITE_FIREBASE_PROJECT_ID && VITE_FIREBASE_APP_ID);
}

export function getFirebaseApp() {
  const existing = getApps().find((app) => app.name === "lapor-daeng");
  if (existing) {
    initializeAppCheckIfConfigured(existing);
    return existing;
  }

  const { VITE_FIREBASE_API_KEY, VITE_FIREBASE_AUTH_DOMAIN,
    VITE_FIREBASE_PROJECT_ID, VITE_FIREBASE_APP_ID } = import.meta.env;
  if (!isFirebaseConfigured()) {
    throw new Error("Konfigurasi Firebase belum lengkap.");
  }

  const app = initializeApp({
    apiKey: VITE_FIREBASE_API_KEY,
    authDomain: VITE_FIREBASE_AUTH_DOMAIN,
    projectId: VITE_FIREBASE_PROJECT_ID,
    appId: VITE_FIREBASE_APP_ID,
  }, "lapor-daeng");
  initializeAppCheckIfConfigured(app);
  return app;
}

function initializeAppCheckIfConfigured(app: ReturnType<typeof initializeApp>) {
  const siteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY;
  if (!siteKey || appCheckInitialized) return;
  if (import.meta.env.DEV && import.meta.env.VITE_APPCHECK_DEBUG === "true" &&
    ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)) {
    Object.assign(self, { FIREBASE_APPCHECK_DEBUG_TOKEN: true });
  }
  initializeAppCheck(app, {
    provider: new ReCaptchaEnterpriseProvider(siteKey),
    isTokenAutoRefreshEnabled: true,
  });
  appCheckInitialized = true;
}
