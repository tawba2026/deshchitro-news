import { Link } from "@tanstack/react-router";

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link to="/" className="inline-flex items-center gap-2" aria-label="DeshChitro home">
      <span className="grid h-10 w-10 place-items-center rounded-sm bg-primary text-xl font-bold text-primary-foreground">দ</span>
      <span className="leading-none">
        <span className={`block text-2xl font-bold ${light ? "text-ink-foreground" : "text-headline"}`}>দেশচিত্র</span>
        <span className="block font-en text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">DeshChitro</span>
      </span>
    </Link>
  );
}
