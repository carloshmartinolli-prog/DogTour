import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { deletePet } from "@/app/actions/pets";
import { AppShell } from "@/components/app-shell";
import { Paw } from "@/components/logo";
import { requireSession } from "@/lib/auth";
import { PET_SIZES, type PetSize } from "@/lib/labels";
import { PetForm } from "./pet-form";

export const metadata: Metadata = { title: "Meus pets" };

type Pet = {
  id: string;
  name: string;
  breed: string | null;
  birth_year: number | null;
  size: PetSize;
  temperament: string | null;
  notes: string | null;
};

export default async function Page() {
  const { supabase, profile } = await requireSession();
  if (profile.role !== "tutor") redirect("/inicio");

  const { data: pets } = await supabase
    .from("pets")
    .select("id, name, breed, birth_year, size, temperament, notes")
    .eq("tutor_id", profile.id)
    .order("created_at")
    .returns<Pet[]>();
  const year = new Date().getFullYear();

  return (
    <AppShell role={profile.role} active="/pets">
      <h1 className="font-display text-3xl font-semibold">Meus pets</h1>
      <p className="mb-6 mt-1 text-mute">O passeador vê essas informações quando você pede um passeio.</p>

      {pets && pets.length > 0 ? (
        <ul className="grid gap-3">
          {pets.map((p) => (
            <li key={p.id} className="flex items-start gap-4 rounded-3xl bg-card p-5">
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-ink">
                <Paw className="size-6" />
              </span>
              <div className="flex-1">
                <b className="text-lg">{p.name}</b>
                <p className="text-sm text-mute">
                  {[p.breed, `porte ${PET_SIZES[p.size].toLowerCase()}`, p.birth_year ? `${year - p.birth_year} anos` : null]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                {p.temperament && <p className="mt-2 text-sm">{p.temperament}</p>}
                {p.notes && <p className="mt-1 text-sm text-mute">{p.notes}</p>}
              </div>
              <form action={deletePet}>
                <input type="hidden" name="id" value={p.id} />
                <button className="rounded-full px-3 py-2 text-sm font-semibold text-mute hover:bg-white hover:text-ink">Remover</button>
              </form>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-3xl bg-card p-6 text-center text-mute">Nenhum pet cadastrado ainda.</p>
      )}

      <h2 className="mb-4 mt-10 font-display text-2xl font-semibold">Adicionar pet</h2>
      <PetForm maxYear={year} />
    </AppShell>
  );
}
