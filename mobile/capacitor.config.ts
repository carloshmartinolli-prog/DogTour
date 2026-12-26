import { existsSync } from "node:fs";
import type { CapacitorConfig } from "@capacitor/cli";

/**
 * O app é uma casca nativa que abre o site do DogTour. Atualizações do site
 * chegam no app na hora, sem passar pela revisão das lojas. Só mudanças aqui
 * ou em plugins nativos exigem nova versão nas lojas.
 *
 * ATENÇÃO: appId é definitivo depois da primeira publicação.
 */
const SITE = "https://dog-tour.vercel.app";

/**
 * O site só liga as notificações quando o app avisa no user agent que sabe
 * recebê-las ("DogTourPush"). No Android isso depende do arquivo do Firebase:
 * sem ele, pedir o push derrubaria o app.
 */
const ANDROID_PUSH = existsSync(new URL("./android/app/google-services.json", import.meta.url));
const UA = "DogTourApp/1";

const config: CapacitorConfig = {
  appId: "br.com.dogtour.app",
  appName: "DogTour",
  webDir: "www",
  appendUserAgent: UA,
  backgroundColor: "#ffffff",
  server: {
    url: `${SITE}/inicio`,
    errorPath: "offline.html",
    cleartext: false,
  },
  android: {
    allowMixedContent: false,
    appendUserAgent: ANDROID_PUSH ? `${UA} DogTourPush` : UA,
  },
  ios: {
    appendUserAgent: `${UA} DogTourPush`,
    contentInset: "never",
    limitsNavigationsToAppBoundDomains: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      launchAutoHide: true,
      backgroundColor: "#ff6b2c",
      showSpinner: false,
    },
    StatusBar: {
      overlaysWebView: true,
      style: "LIGHT",
    },
    PushNotifications: {
      presentationOptions: ["badge", "sound", "alert"],
    },
  },
};

export default config;
