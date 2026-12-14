import { getApps, initializeApp } from "firebase/app";
import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
} from "firebase/app-check";

export function getFirebaseApp() {
  const existing = getApps().find((app) => app.name === "lapor-daeng");
  if (existing) return existing;

  const { VITE_FIREBASE_API_KEY, VITE_FIREBASE_AUTH_DOMAIN,
    VITE_FIREBASE_PROJECT_ID, VITE_FIREBASE_APP_ID,
    VITE_RECAPTCHA_SITE_KEY } = import.meta.env;
  if (!VITE_FIREBASE_API_KEY || !VITE_FIREBASE_AUTH_DOMAIN ||
    !VITE_FIREBASE_PROJECT_ID || !VITE_FIREBASE_APP_ID || !VITE_RECAPTCHA_SITE_KEY) {
    throw new Error("Konfigurasi Firebase dan App Check belum lengkap.");
  }

  const app = initializeApp({
    apiKey: VITE_FIREBASE_API_KEY,
    authDomain: VITE_FIREBASE_AUTH_DOMAIN,
    projectId: VITE_FIREBASE_PROJECT_ID,
    appId: VITE_FIREBASE_APP_ID,
  }, "lapor-daeng");
  initializeAppCheck(app, {
    provider: new ReCaptchaEnterpriseProvider(VITE_RECAPTCHA_SITE_KEY),
    isTokenAutoRefreshEnabled: true,
  });
  return app;
}
