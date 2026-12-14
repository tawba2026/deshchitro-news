import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { z } from "zod";
import { searchArticlesQuery, toBn } from "@/lib/news";
import { NewsCard } from "@/components/site/NewsCard";

export const Route = createFileRoute("/search")({
  validateSearch: z.object({ q: z.string().optional(), page: z.number().optional() }),
  loaderDeps: ({ search }) => ({ q: search.q ?? "", page: Math.max(1, Math.floor(search.page || 1)) }),
  head: () => ({
    meta: [
      { title: "খবর খুঁজুন | দেশচিত্র" },
      { name: "description", content: "দেশচিত্রে খবর খুঁজুন।" },
      { property: "og:title", content: "খবর খুঁজুন | দেশচিত্র" },
      { property: "og:description", content: "দেশচিত্রে খবর খুঁজুন।" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(searchArticlesQuery(deps.q, deps.page)),
  pendingComponent: () => <p role="status" className="p-10 text-center">খোঁজা হচ্ছে…</p>,
  component: SearchPage,
  errorComponent: () => <p className="p-10 text-center">লোড করা যায়নি।</p>,
  notFoundComponent: () => <p className="p-10 text-center">পাওয়া যায়নি।</p>,
});

function SearchPage() {
  const { q = "", page: rawPage } = Route.useSearch();
  const page = Math.max(1, Math.floor(rawPage || 1));
  const { data: { items, total } } = useSuspenseQuery(searchArticlesQuery(q, page));
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="mb-3 text-2xl font-bold text-headline">"{q}" — অনুসন্ধানের ফলাফল</h1>
      <p className="mb-8 text-muted-foreground">{q.trim() ? `${toBn(total)}টি খবর পাওয়া গেছে` : "খবরের শব্দ বা বিভাগের নাম লিখে অনুসন্ধান করুন।"}</p>
      {items.length === 0 && q.trim() ? <p className="text-muted-foreground">কোনো খবর পাওয়া যায়নি।</p> : (
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">{items.map((a) => <NewsCard key={a.id} a={a} showCategory />)}</div>
      )}
      <nav aria-label="ফলাফলের পৃষ্ঠা" className="mt-8 flex gap-4">
        {page > 1 && <Link to="/search" search={{ q, page: page - 1 }} className="rounded-sm border border-border px-4 py-2 text-primary">আগের পৃষ্ঠা</Link>}
        {page * 24 < total && <Link to="/search" search={{ q, page: page + 1 }} className="rounded-sm border border-border px-4 py-2 text-primary">পরের পৃষ্ঠা</Link>}
      </nav>
    </div>
  );
}
