import Link from "next/link";
import { Logo } from "@/components/logo";
import { PushSetup } from "@/components/push-setup";
import type { Role } from "@/lib/auth";

const NAV: Record<Role, { href: string; label: string }[]> = {
  tutor: [
    { href: "/inicio", label: "Início" },
    { href: "/buscar", label: "Buscar" },
    { href: "/passeios", label: "Passeios" },
    { href: "/agenda", label: "Agenda" },
    { href: "/pets", label: "Pets" },
    { href: "/perfil", label: "Perfil" },
  ],
  walker: [
    { href: "/inicio", label: "Início" },
    { href: "/passeios", label: "Passeios" },
    { href: "/agenda", label: "Agenda" },
    { href: "/verificacao", label: "Verificação" },
    { href: "/perfil", label: "Perfil" },
  ],
  admin: [
    { href: "/inicio", label: "Início" },
    { href: "/admin/verificacoes", label: "Verificações" },
    { href: "/perfil", label: "Perfil" },
  ],
};

export function AppShell({ role, active, children }: { role: Role; active: string; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-white">
      <header className="sticky top-[env(safe-area-inset-top)] z-10 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2 px-4 py-3">
          <Link href="/inicio" aria-label="DogTour, início">
            <Logo className="text-xl" />
          </Link>
          <nav className="flex flex-wrap items-center gap-1 text-sm font-semibold">
            {NAV[role].map((n) => (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active === n.href ? "page" : undefined}
                className={`rounded-full px-3 py-2 ${active === n.href ? "bg-brand-soft text-brand-ink" : "text-mute hover:text-ink"}`}
              >
                {n.label}
              </Link>
            ))}
            <form action="/sair" method="post">
              <button className="rounded-full px-3 py-2 text-mute hover:text-ink">Sair</button>
            </form>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 pb-16 pt-6">
        <PushSetup />
        {children}
      </main>
    </div>
  );
}
