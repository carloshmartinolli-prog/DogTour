import Link from "next/link";
import { LegalLinks } from "@/components/legal-page";
import { Logo, Paw } from "@/components/logo";

const POINTS = [
  { t: "Agenda que combina", d: "Marque os horários do seu cão e veja só os passeadores livres neles." },
  { t: "Passeadores verificados", d: "Documento, selfie e certidão de antecedentes conferidos antes do primeiro passeio." },
  { t: "Avaliações reais", d: "Só avalia quem concluiu um passeio pelo app. Nenhuma nota fabricada." },
  { t: "Conheça antes", d: "Passeio de apresentação gratuito, com você junto, antes de fechar." },
];

export default function Home() {
  return (
    <main>
      <section className="bg-brand px-4 pb-14 pt-6 sm:px-8">
        <div className="mx-auto max-w-5xl">
          <nav className="flex items-center justify-between">
            <span className="rounded-full bg-white px-4 py-2 shadow-sm">
              <Logo className="text-xl" />
            </span>
            <Link href="/entrar" className="rounded-full px-4 py-2 font-bold text-ink hover:bg-white/30">
              Entrar
            </Link>
          </nav>
          <div className="mt-12 grid items-center gap-10 md:grid-cols-[1.2fr_1fr]">
            <div>
              <h1 className="font-display text-4xl font-semibold leading-[1.05] tracking-tight text-ink sm:text-5xl">
                O passeador certo, no horário do seu cão.
              </h1>
              <p className="mt-4 max-w-xl text-lg text-ink/80">
                Compare agenda, percursos e avaliações verificadas de passeadores do seu bairro. Conheça antes de contratar.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/cadastro" className="min-h-12 rounded-2xl bg-ink px-6 py-3 font-bold text-white">
                  Encontrar passeador
                </Link>
                <Link href="/cadastro?perfil=passeador" className="min-h-12 rounded-2xl bg-white px-6 py-3 font-bold text-ink">
                  Sou passeador
                </Link>
              </div>
            </div>
            <div className="relative mx-auto aspect-square w-full max-w-sm rounded-[2.5rem] bg-white/95 p-6 shadow-2xl">
              <svg viewBox="0 0 300 300" className="size-full" aria-hidden="true">
                <rect width="300" height="300" rx="28" fill="#eef2e6" />
                <path d="M0 80 L300 60 M0 200 L300 220 M80 0 L60 300 M210 0 L230 300" stroke="#fff" strokeWidth="14" />
                <ellipse cx="150" cy="140" rx="80" ry="52" fill="#c6e6b5" />
                <path d="M40 250 Q90 120 150 150 T260 60" fill="none" stroke="#ff6b2c" strokeWidth="9" strokeLinecap="round" />
                <circle cx="40" cy="250" r="12" fill="#fff" stroke="#ff6b2c" strokeWidth="6" />
                <circle cx="260" cy="60" r="14" fill="#ff6b2c" />
              </svg>
              <div className="absolute -bottom-5 left-6 right-6 flex items-center gap-3 rounded-2xl bg-white p-3 shadow-lg">
                <span className="grid size-10 place-items-center rounded-full bg-brand-soft text-brand-ink">
                  <Paw className="size-5" />
                </span>
                <span className="text-sm">
                  <b className="block">Livre nos 4 horários do seu cão</b>
                  <span className="text-mute">Avaliação verificada · 2,4 km de percurso</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section className="px-4 py-14 sm:px-8">
        <div className="mx-auto grid max-w-5xl gap-6 sm:grid-cols-2">
          {POINTS.map((p) => (
            <div key={p.t} className="rounded-3xl bg-card p-6">
              <h2 className="font-display text-xl font-semibold">{p.t}</h2>
              <p className="mt-2 text-mute">{p.d}</p>
            </div>
          ))}
        </div>
      </section>
      <footer className="border-t border-line px-4 py-8 text-center text-sm text-mute">
        <p>DogTour · passeios de cães com confiança</p>
        <LegalLinks className="mt-3" />
      </footer>
    </main>
  );
}
