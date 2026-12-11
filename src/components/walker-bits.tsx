/** Peças visuais compartilhadas entre a busca e o perfil público do passeador. */

export function Avatar({ name, url, size = "size-14" }: { name: string; url?: string | null; size?: string }) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt="" className={`${size} shrink-0 rounded-full object-cover`} />;
  }
  return (
    <span aria-hidden="true" className={`${size} grid shrink-0 place-items-center rounded-full bg-brand-soft font-display text-lg font-semibold text-brand-ink`}>
      {initials}
    </span>
  );
}

export function Badges({ founder }: { founder: boolean }) {
  return (
    <span className="flex flex-wrap gap-1.5">
      <span className="rounded-full bg-park-soft px-2 py-0.5 text-xs font-bold text-park">✓ Verificado</span>
      {founder && <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs font-bold text-brand-ink">Fundador</span>}
    </span>
  );
}

export function Rating({ avg, count }: { avg: number; count: number }) {
  if (!count) return <span className="text-sm text-mute">Novo no DogTour</span>;
  return (
    <span className="text-sm">
      <b>★ {Number(avg).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</b>{" "}
      <span className="text-mute">
        ({count} {count === 1 ? "avaliação" : "avaliações"})
      </span>
    </span>
  );
}
