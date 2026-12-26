import { type NextRequest, NextResponse } from "next/server";
import { PUSH_COOKIE } from "@/lib/push";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  // Quem sai do app para de receber os avisos neste aparelho.
  const token = request.cookies.get(PUSH_COOKIE)?.value;
  if (token) await supabase.from("push_tokens").delete().eq("token", token);
  await supabase.auth.signOut();
  const res = NextResponse.redirect(new URL("/", request.url), { status: 303 });
  res.cookies.delete(PUSH_COOKIE);
  return res;
}
