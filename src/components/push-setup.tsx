"use client";

import { useEffect, useState } from "react";
import { registerPushToken } from "@/app/actions/push";
import { PUSH_COOKIE, PUSH_UA } from "@/lib/push";

const DISMISS_KEY = "dt_push_dismissed";
const DISMISS_DAYS = 14;
let started = false; // os ouvintes nativos são do app inteiro, não da página

async function plugin() {
  const { Capacitor } = await import("@capacitor/core");
  if (!Capacitor.isNativePlatform() || !navigator.userAgent.includes(PUSH_UA)) return null;
  const { PushNotifications } = await import("@capacitor/push-notifications");
  return { PushNotifications, platform: Capacitor.getPlatform() };
}

async function start() {
  const p = await plugin();
  if (!p || started) return;
  started = true;
  const { PushNotifications, platform } = p;
  await PushNotifications.addListener("registration", ({ value }) => {
    document.cookie = `${PUSH_COOKIE}=${encodeURIComponent(value)}; path=/; max-age=31536000; secure; samesite=lax`;
    void registerPushToken(value, platform);
  });
  await PushNotifications.addListener("registrationError", (e) => console.error("[DogTour] Push:", e.error));
  // Toque no aviso: abre a tela do passeio.
  await PushNotifications.addListener("pushNotificationActionPerformed", ({ notification }) => {
    const url = notification.data?.url;
    if (typeof url === "string" && url.startsWith("/")) window.location.href = url;
  });
  await PushNotifications.register();
}

/**
 * No app nativo: registra o aparelho se a pessoa já permitiu os avisos, ou
 * mostra um convite para permitir. No navegador não faz nada.
 */
export function PushSetup() {
  const [ask, setAsk] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      const p = await plugin();
      if (!p) return;
      const { receive } = await p.PushNotifications.checkPermissions();
      if (receive === "granted") return start();
      const dismissed = Number(localStorage.getItem(DISMISS_KEY) ?? 0);
      if (receive !== "denied" && Date.now() - dismissed > DISMISS_DAYS * 864e5 && alive) setAsk(true);
    })().catch((e) => console.error("[DogTour] Push:", e));
    return () => {
      alive = false;
    };
  }, []);

  if (!ask) return null;

  const enable = async () => {
    setAsk(false);
    const p = await plugin();
    if (!p) return;
    const { receive } = await p.PushNotifications.requestPermissions();
    if (receive === "granted") await start();
  };
  const later = () => {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
    setAsk(false);
  };

  return (
    <div role="status" className="mb-6 rounded-3xl bg-brand-soft p-5">
      <p className="font-bold text-brand-ink">Ative as notificações</p>
      <p className="mt-1 text-sm text-ink/80">Saiba na hora quando chegar um pedido, quando o passeio for confirmado e quando ele começar.</p>
      <div className="mt-4 flex gap-3">
        <button onClick={enable} className="min-h-11 rounded-2xl bg-brand px-5 font-bold text-white">
          Ativar
        </button>
        <button onClick={later} className="min-h-11 rounded-2xl px-4 font-semibold text-mute">
          Agora não
        </button>
      </div>
    </div>
  );
}
