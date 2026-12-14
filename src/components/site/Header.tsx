import { ClientOnly, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Search, CloudSun, MapPin, Facebook, Youtube } from "lucide-react";
import { Logo } from "./Logo";
import { CATEGORIES, allArticlesQuery, latestHeadlines, toBn } from "@/lib/news";

function XIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
      <path d="M18.9 2H22l-6.8 7.8L23 22h-6.3l-4.9-6.4L6 22H3l7.3-8.3L1 2h6.4l4.4 5.9L18.9 2Zm-1.1 18h1.7L6.3 3.9H4.5L17.8 20Z" />
    </svg>
  );
}

function Weather() {
  const [temp, setTemp] = useState<number | null>(null);
  useEffect(() => {
    fetch("https://api.open-meteo.com/v1/forecast?latitude=23.81&longitude=90.41&current=temperature_2m")
      .then((r) => r.json())
      .then((d: { current?: { temperature_2m?: number } }) => {
        if (typeof d.current?.temperature_2m === "number") setTemp(Math.round(d.current.temperature_2m));
      })
      .catch(() => {});
  }, []);
  return (
    <span className="inline-flex items-center gap-1">
      <CloudSun className="h-4 w-4 text-primary" />
      {temp === null ? "—" : `${toBn(temp)}°সে`}
    </span>
  );
}

function Dates() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => setNow(new Date()), []);
  if (!now) return <span>&nbsp;</span>;
  const bn = new Intl.DateTimeFormat("bn-BD", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Dhaka" }).format(now);
  const en = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" }).format(now);
  return (
    <span>
      {bn} <span className="font-en text-muted-foreground">| {en}</span>
    </span>
  );
}

export function Header() {
  const [q, setQ] = useState("");
  const navigate = useNavigate();
  return (
    <header>
      <div className="border-b border-border bg-secondary text-xs sm:text-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-1.5">
          <Dates />
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4 text-primary" />ঢাকা, বাংলাদেশ</span>
            <Weather />
          </div>
        </div>
      </div>
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between">
        <Logo />
        <div className="flex items-center gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              navigate({ to: "/search", search: { q } });
            }}
            className="flex min-w-0 flex-1 items-center rounded-sm border border-input sm:w-72 sm:flex-none"
          >
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="খবর খুঁজুন…" aria-label="খবর খুঁজুন" className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm outline-hidden" />
            <button type="submit" aria-label="Search" className="px-3 text-muted-foreground hover:text-primary"><Search className="h-4 w-4" /></button>
          </form>
          <div className="flex shrink-0 items-center gap-1">
            <a href="https://facebook.com" target="_blank" rel="noreferrer" aria-label="Facebook" className="grid h-8 w-8 place-items-center rounded-full bg-secondary hover:bg-primary hover:text-primary-foreground"><Facebook className="h-4 w-4" /></a>
            <a href="https://youtube.com" target="_blank" rel="noreferrer" aria-label="YouTube" className="grid h-8 w-8 place-items-center rounded-full bg-secondary hover:bg-primary hover:text-primary-foreground"><Youtube className="h-4 w-4" /></a>
            <a href="https://x.com" target="_blank" rel="noreferrer" aria-label="X" className="grid h-8 w-8 place-items-center rounded-full bg-secondary hover:bg-primary hover:text-primary-foreground"><XIcon /></a>
          </div>
        </div>
      </div>
    </header>
  );
}

export function NavBar() {
  return (
    <nav className="sticky top-0 z-40 border-y-2 border-headline bg-background shadow-xs">
      <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4">
        {CATEGORIES.map((c) => (
          <Link
            key={c.slug}
            to="/category/$slug"
            params={{ slug: c.slug }}
            className="shrink-0 border-b-2 border-transparent px-3 py-3 font-semibold text-headline hover:text-primary"
            activeProps={{ className: "!border-primary text-primary" }}
          >
            {c.bn}
          </Link>
        ))}
      </div>
    </nav>
  );
}

// Rendered only in the browser so server and browser can never produce two copies of the bar.
export function BreakingTicker() {
  return <ClientOnly fallback={null}><TickerBar /></ClientOnly>;
}

function TickerBar() {
  const { data } = useQuery(allArticlesQuery());
  const items = latestHeadlines(data ?? []);
  if (items.length === 0) return null;
  return (
    <div className="bg-primary text-primary-foreground">
      <div className="mx-auto flex max-w-7xl items-stretch">
        <span className="z-10 shrink-0 bg-headline px-4 py-2 font-bold">ব্রেকিং নিউজ</span>
        <div className="relative flex-1 overflow-hidden">
          <div className="animate-ticker flex w-max gap-10 whitespace-nowrap py-2 pl-[100%]">
            {items.map((a) => (
              <Link key={a.id} to="/article/$id" params={{ id: a.id }} className="font-medium hover:underline">
                ● {a.title}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
