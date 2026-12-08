export function Paw({ className = "size-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <g fill="currentColor">
        <ellipse cx="16" cy="21" rx="7" ry="6" />
        <ellipse cx="7" cy="13" rx="3" ry="4" />
        <ellipse cx="25" cy="13" rx="3" ry="4" />
        <ellipse cx="12" cy="7" rx="3" ry="4" />
        <ellipse cx="20" cy="7" rx="3" ry="4" />
      </g>
    </svg>
  );
}

export function Logo({ className = "text-2xl" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-display font-semibold text-brand-ink ${className}`}>
      <Paw className="size-[1.1em]" />
      DogTour
    </span>
  );
}
