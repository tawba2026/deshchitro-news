import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useHydrated } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, LoaderCircle, Search, X } from "lucide-react";
import { articleImage, categoryName, searchArticlesQuery, toBn } from "@/lib/news";

export function NewsSearch() {
  const params = useSearch({ strict: false });
  const [q, setQ] = useState(params.q ?? "");
  const [term, setTerm] = useState("");
  const [open, setOpen] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const hydrated = useHydrated();
  useEffect(() => { setQ(params.q ?? ""); setOpen(false); }, [params.q]);
  useEffect(() => {
    const timer = setTimeout(() => setTerm(q.trim()), 250);
    return () => clearTimeout(timer);
  }, [q]);
  const results = useQuery({ ...searchArticlesQuery(term, 1, 6), enabled: open && !!term });
  const show = open && !!q.trim();
  const pending = q.trim() !== term || results.isPending;
  return (
    <form ref={form} role="search" className="relative min-w-0 flex-1 sm:w-80 sm:flex-none"
      onSubmit={(event) => {
        event.preventDefault();
        if (!q.trim()) return;
        setOpen(false);
        navigate({ to: "/search", search: { q: q.trim() } });
      }}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
      onKeyDown={(event) => {
        if (event.key === "Escape") { setOpen(false); input.current?.focus(); }
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          const links = Array.from(form.current?.querySelectorAll<HTMLAnchorElement>("a") ?? []);
          if (!links.length) return;
          event.preventDefault();
          const current = links.indexOf(event.target as HTMLAnchorElement);
          const next = event.key === "ArrowDown" ? (current + 1) % links.length : (current <= 0 ? links.length - 1 : current - 1);
          links[next]?.focus();
        }
      }}>
      <div className="flex items-center rounded-sm border border-input bg-background focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
        <input ref={input} type="search" autoComplete="off" value={q} disabled={!hydrated}
          onChange={(event) => { setQ(event.target.value); setOpen(true); }} onFocus={() => setOpen(true)}
          placeholder="খবর বা বিভাগ খুঁজুন…" aria-label="খবর খুঁজুন" aria-expanded={show} aria-controls={show ? "news-search-results" : undefined}
          className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-sm outline-hidden" />
        {q && <button type="button" aria-label="অনুসন্ধান মুছুন" className="p-2 text-muted-foreground hover:text-primary"
          onClick={() => { setQ(""); setOpen(false); input.current?.focus(); }}><X className="h-4 w-4" /></button>}
        <button type="submit" disabled={!hydrated || !q.trim()} aria-label="Search" className="p-3 text-primary disabled:text-muted-foreground"><Search className="h-4 w-4" /></button>
      </div>
      {show && <section id="news-search-results" aria-label="তাৎক্ষণিক অনুসন্ধান" className="absolute top-full right-0 left-0 z-50 mt-2 max-h-[65vh] overflow-y-auto rounded-md border border-border bg-background shadow-xl sm:left-auto sm:w-[440px]">
        <div role="status" className="border-b border-border px-4 py-3 text-sm text-muted-foreground">
          {pending ? <span className="flex items-center gap-2"><LoaderCircle className="h-4 w-4 animate-spin" />খোঁজা হচ্ছে…</span> : results.isError ? "খবর লোড করা যায়নি। আবার চেষ্টা করুন।" : `${toBn(results.data?.total ?? 0)}টি খবর পাওয়া গেছে`}
        </div>
        {!pending && results.isError && <button type="button" className="p-4 text-primary" onClick={() => results.refetch()}>আবার চেষ্টা করুন</button>}
        {!pending && !results.isError && results.data?.items.map((a) => <Link key={a.id} to="/article/$id" params={{ id: a.id }} onClick={() => setOpen(false)}
          className="flex items-center gap-3 border-b border-border px-4 py-3 hover:bg-secondary focus:bg-secondary focus:outline-hidden">
          {articleImage(a)
            ? <img src={articleImage(a)} alt="" loading="lazy" className="h-14 w-20 shrink-0 rounded-sm object-cover" />
            : <span aria-hidden="true" className="grid h-14 w-20 shrink-0 place-items-center rounded-sm bg-muted text-xs text-muted-foreground">ছবি নেই</span>}
          <span className="min-w-0">
            <span className="block text-xs font-semibold text-primary">{categoryName(a.category)}</span>
            <span className="mt-1 block text-sm leading-relaxed font-semibold text-headline">{a.title}</span>
          </span>
        </Link>)}
        {!pending && !results.isError && results.data?.total === 0 && <p className="px-4 py-5 text-sm text-muted-foreground">কোনো খবর পাওয়া যায়নি। অন্য শব্দ বা বিভাগের নাম লিখুন।</p>}
        {!pending && !!results.data?.total && <Link to="/search" search={{ q: term }} onClick={() => setOpen(false)} className="flex items-center justify-between bg-secondary px-4 py-3 text-sm font-bold text-primary">সব ফলাফল দেখুন<ArrowRight className="h-4 w-4" /></Link>}
      </section>}
    </form>
  );
}
