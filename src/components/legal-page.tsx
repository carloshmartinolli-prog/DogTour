import Link from "next/link";
import { Logo } from "@/components/logo";
import { LEGAL } from "@/lib/legal";

/** Moldura das páginas públicas de texto (privacidade, termos, exclusão). */
export function LegalPage({ title, children, dated = true }: { title: string; children: React.ReactNode; dated?: boolean }) {
  return (
    <main className="min-h-dvh bg-card px-4 py-8 sm:py-12">
      <div className="mx-auto w-full max-w-2xl">
        <Link href="/" className="mb-6 inline-block rounded-full bg-white px-4 py-2 shadow-sm">
          <Logo className="text-xl" />
        </Link>
        <article className="legal rounded-3xl bg-white p-6 shadow-sm sm:p-10">
          <h1 className="font-display text-3xl font-semibold">{title}</h1>
          {dated && <p className="mt-1 text-sm text-mute">Atualizado em {LEGAL.updatedAt}</p>}
          {children}
        </article>
        <LegalLinks className="mt-6" />
      </div>
    </main>
  );
}

export function LegalLinks({ className = "" }: { className?: string }) {
  return (
    <nav className={`flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-mute ${className}`}>
      <Link href="/termos" className="underline-offset-4 hover:underline">Termos de uso</Link>
      <Link href="/privacidade" className="underline-offset-4 hover:underline">Privacidade</Link>
      <Link href="/excluir-conta" className="underline-offset-4 hover:underline">Excluir conta</Link>
    </nav>
  );
}

/** Como falar com o DogTour: e-mail, quando houver; senão, o caminho dentro do app. */
export function Contact() {
  return LEGAL.email ? (
    <a href={`mailto:${LEGAL.email}`} className="font-semibold text-brand-ink underline">{LEGAL.email}</a>
  ) : (
    <span>nosso e-mail de contato (em breve nesta página)</span>
  );
}
