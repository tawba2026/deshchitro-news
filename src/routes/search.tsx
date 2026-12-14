import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { z } from "zod";
import { allArticlesQuery } from "@/lib/news";
import { NewsCard } from "@/components/site/NewsCard";

export const Route = createFileRoute("/search")({
  validateSearch: z.object({ q: z.string().optional() }),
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
  loader: ({ context }) => context.queryClient.ensureQueryData(allArticlesQuery()),
  component: SearchPage,
  errorComponent: () => <p className="p-10 text-center">লোড করা যায়নি।</p>,
  notFoundComponent: () => <p className="p-10 text-center">পাওয়া যায়নি।</p>,
});

function SearchPage() {
  const { q = "" } = Route.useSearch();
  const { data } = useSuspenseQuery(allArticlesQuery());
  const term = q.trim().toLowerCase();
  const items = term ? data.filter((a) => (a.title + " " + a.summary).toLowerCase().includes(term)) : [];
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="mb-8 text-2xl font-bold text-headline">"{q}" — অনুসন্ধানের ফলাফল</h1>
      {items.length === 0 ? <p className="text-muted-foreground">কোনো খবর পাওয়া যায়নি।</p> : (
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">{items.map((a) => <NewsCard key={a.id} a={a} showCategory />)}</div>
      )}
    </div>
  );
}
