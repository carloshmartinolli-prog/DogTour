import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Diagnóstico da configuração. Mostra só se cada item está certo,
 * nunca o valor das chaves.
 */
export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const key = (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "").trim();
  const site = process.env.NEXT_PUBLIC_SITE_URL?.trim() ?? "";
  const problemas: string[] = [];

  const urlOk = /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url);
  if (!url) problemas.push("NEXT_PUBLIC_SUPABASE_URL não está definida na Vercel.");
  else if (!urlOk) problemas.push("NEXT_PUBLIC_SUPABASE_URL deveria ser no formato https://xxxx.supabase.co, sem nada depois.");

  let tipoChave = "ausente";
  if (key.startsWith("sb_publishable_")) tipoChave = "publishable (correta)";
  else if (key.startsWith("sb_secret_")) tipoChave = "SECRETA";
  else if (key.split(".").length === 3) {
    try {
      const role = JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString()).role;
      tipoChave = role === "anon" ? "anon (correta)" : role === "service_role" ? "SECRETA" : `desconhecida (${role})`;
    } catch {
      tipoChave = "inválida";
    }
  } else if (key) tipoChave = "inválida";
  if (tipoChave === "ausente") problemas.push("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY não está definida na Vercel.");
  if (tipoChave === "SECRETA")
    problemas.push("URGENTE: a chave usada é a SECRETA (service_role). Troque pela publishable e gere uma nova chave secreta no Supabase.");
  if (tipoChave.startsWith("inválida") || tipoChave.startsWith("desconhecida")) problemas.push("A chave do Supabase não foi reconhecida. Copie de novo a publishable key.");

  if (!site) problemas.push("NEXT_PUBLIC_SITE_URL não está definida (os links de confirmação de e-mail vão falhar).");
  else if (!site.startsWith("https://")) problemas.push("NEXT_PUBLIC_SITE_URL deveria começar com https://");

  let supabaseResponde: boolean | null = null;
  let tabelasCriadas: boolean | null = null;
  if (urlOk && (tipoChave.includes("correta"))) {
    const base = url.replace(/\/$/, "");
    const headers = { apikey: key };
    try {
      const health = await fetch(`${base}/auth/v1/health`, { headers, cache: "no-store" });
      supabaseResponde = health.ok;
      if (!health.ok) problemas.push(`O Supabase respondeu com erro ${health.status}. Confira se a URL e a chave são do mesmo projeto.`);
      const rest = await fetch(`${base}/rest/v1/profiles?select=id&limit=1`, { headers, cache: "no-store" });
      const body = await rest.text();
      tabelasCriadas = !/PGRST205|does not exist|Could not find the table/i.test(body);
      if (!tabelasCriadas) problemas.push("As tabelas não existem: rode os arquivos SQL de supabase/migrations no SQL Editor.");
    } catch {
      supabaseResponde = false;
      problemas.push("Não foi possível falar com o Supabase. Confira a URL.");
    }
  }

  return NextResponse.json(
    {
      tudo_certo: problemas.length === 0,
      problemas,
      detalhes: {
        supabase_url: url ? (urlOk ? "ok" : "formato errado") : "ausente",
        chave: tipoChave,
        site_url: site || "ausente",
        supabase_responde: supabaseResponde,
        tabelas_criadas: tabelasCriadas,
      },
    },
    { headers: { "cache-control": "no-store" } },
  );
}
