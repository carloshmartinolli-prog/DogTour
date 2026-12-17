import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { LegalLinks } from "@/components/legal-page";
import { requireSession } from "@/lib/auth";
import { DeleteAccount } from "./delete-account";
import { ProfileForm, type WalkerFields } from "./profile-form";

export const metadata: Metadata = { title: "Perfil" };

export default async function Page() {
  const { supabase, profile, user } = await requireSession();
  const { data: priv } = await supabase.from("profile_private").select("phone").eq("id", profile.id).single<{ phone: string | null }>();
  let walker: WalkerFields | null = null;
  if (profile.role === "walker") {
    const { data } = await supabase
      .from("walker_profiles")
      .select("bio, experience_years, price_30, price_60, tags")
      .eq("id", profile.id)
      .single<WalkerFields>();
    walker = data;
  }
  return (
    <AppShell role={profile.role} active="/perfil">
      <h1 className="font-display text-3xl font-semibold">Seu perfil</h1>
      <p className="mb-6 mt-1 text-mute">{user.email}</p>
      <ProfileForm
        role={profile.role}
        base={{ full_name: profile.full_name, neighborhood: profile.neighborhood ?? "", city: profile.city ?? "", phone: priv?.phone ?? "" }}
        walker={walker}
      />
      <DeleteAccount />
      <LegalLinks className="mt-6" />
    </AppShell>
  );
}
