// DogTour: entrega de notificações push.
//
// Chamada só pelo banco (função public.notify_user, via pg_net), com o
// cabeçalho x-push-secret. Entrega pelo Firebase Cloud Messaging (Android) e
// pelo APNs da Apple (iPhone).
//
// Segredos (Supabase → Edge Functions → Secrets):
//   PUSH_SECRET                o mesmo valor do segredo "push_secret" do Vault
//   FIREBASE_SERVICE_ACCOUNT   JSON da conta de serviço do Firebase (Android)
//   APNS_KEY                   conteúdo do arquivo .p8 da Apple (iPhone)
//   APNS_KEY_ID, APNS_TEAM_ID  identificadores da chave e da equipe na Apple
//   APNS_BUNDLE_ID             br.com.dogtour.app
//   APNS_SANDBOX               "1" só para apps instalados pelo Xcode
//
// Sem os segredos de uma plataforma, os avisos dela são ignorados.

type Device = { token: string; platform: "android" | "ios" };
type Message = { tokens: Device[]; title: string; body: string; url: string };

const env = (k: string) => Deno.env.get(k) ?? "";

// ------------------------------------------------------------- utilidades
const enc = new TextEncoder();
const b64url = (bytes: Uint8Array | string) => {
  const b = typeof bytes === "string" ? enc.encode(bytes) : bytes;
  let s = "";
  for (const c of b) s += String.fromCharCode(c);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const pemToDer = (pem: string) => {
  const b = atob(pem.replace(/-----[^-]+-----/g, "").replace(/\s+/g, ""));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
};
async function signJwt(header: object, payload: object, key: CryptoKey, algo: AlgorithmIdentifier | EcdsaParams) {
  const unsigned = `${b64url(JSON.stringify(header))}.${b64url(JSON.stringify(payload))}`;
  const sig = new Uint8Array(await crypto.subtle.sign(algo, key, enc.encode(unsigned)));
  return `${unsigned}.${b64url(sig)}`;
}

// ------------------------------------------------------------- Android (FCM)
let fcmCache: { token: string; exp: number; project: string } | null = null;

async function fcmAccess() {
  const now = Math.floor(Date.now() / 1000);
  if (fcmCache && fcmCache.exp - 60 > now) return fcmCache;
  const sa = JSON.parse(env("FIREBASE_SERVICE_ACCOUNT"));
  const key = await crypto.subtle.importKey(
    "pkcs8",
    pemToDer(sa.private_key),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const jwt = await signJwt(
    { alg: "RS256", typ: "JWT" },
    {
      iss: sa.client_email,
      scope: "https://www.googleapis.com/auth/firebase.messaging",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    },
    key,
    "RSASSA-PKCS1-v1_5",
  );
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: jwt }),
  });
  if (!res.ok) throw new Error(`Firebase recusou a conta de serviço: ${res.status} ${await res.text()}`);
  const data = await res.json();
  fcmCache = { token: data.access_token, exp: now + data.expires_in, project: sa.project_id };
  return fcmCache;
}

async function sendAndroid(token: string, m: Message) {
  const { token: access, project } = await fcmAccess();
  const res = await fetch(`https://fcm.googleapis.com/v1/projects/${project}/messages:send`, {
    method: "POST",
    headers: { authorization: `Bearer ${access}`, "content-type": "application/json" },
    body: JSON.stringify({
      message: {
        token,
        notification: { title: m.title, body: m.body },
        data: { url: m.url },
        android: { priority: "high", notification: { sound: "default", color: "#ff6b2c" } },
      },
    }),
  });
  if (!res.ok) throw new Error(`FCM ${res.status}: ${await res.text()}`);
}

// ------------------------------------------------------------- iPhone (APNs)
let apnsCache: { jwt: string; iat: number } | null = null;

async function apnsJwt() {
  const now = Math.floor(Date.now() / 1000);
  if (apnsCache && now - apnsCache.iat < 45 * 60) return apnsCache.jwt; // a Apple aceita até 1 h
  const key = await crypto.subtle.importKey("pkcs8", pemToDer(env("APNS_KEY")), { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const jwt = await signJwt({ alg: "ES256", kid: env("APNS_KEY_ID") }, { iss: env("APNS_TEAM_ID"), iat: now }, key, {
    name: "ECDSA",
    hash: "SHA-256",
  });
  apnsCache = { jwt, iat: now };
  return jwt;
}

async function sendIos(token: string, m: Message) {
  const host = env("APNS_SANDBOX") === "1" ? "api.sandbox.push.apple.com" : "api.push.apple.com";
  const res = await fetch(`https://${host}/3/device/${token}`, {
    method: "POST",
    headers: {
      authorization: `bearer ${await apnsJwt()}`,
      "apns-topic": env("APNS_BUNDLE_ID") || "br.com.dogtour.app",
      "apns-push-type": "alert",
      "apns-priority": "10",
      "content-type": "application/json",
    },
    body: JSON.stringify({ aps: { alert: { title: m.title, body: m.body }, sound: "default" }, url: m.url }),
  });
  if (!res.ok) throw new Error(`APNs ${res.status}: ${await res.text()}`);
}

// ------------------------------------------------------------- entrada
Deno.serve(async (req) => {
  const secret = env("PUSH_SECRET");
  if (!secret || req.headers.get("x-push-secret") !== secret) return new Response("proibido", { status: 403 });

  let m: Message;
  try {
    m = await req.json();
    if (!Array.isArray(m.tokens) || !m.title || !m.body) throw new Error();
  } catch {
    return new Response("mensagem inválida", { status: 400 });
  }

  const canAndroid = Boolean(env("FIREBASE_SERVICE_ACCOUNT"));
  const canIos = Boolean(env("APNS_KEY") && env("APNS_KEY_ID") && env("APNS_TEAM_ID"));
  const jobs = m.tokens.map((d) =>
    d.platform === "ios"
      ? canIos ? sendIos(d.token, m) : Promise.resolve()
      : canAndroid ? sendAndroid(d.token, m) : Promise.resolve()
  );
  const results = await Promise.allSettled(jobs);
  const failed = results.filter((r) => r.status === "rejected") as PromiseRejectedResult[];
  for (const f of failed) console.error("[DogTour] Aviso não entregue:", String(f.reason));
  return Response.json({ sent: results.length - failed.length, failed: failed.length });
});
