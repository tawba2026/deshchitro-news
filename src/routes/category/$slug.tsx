import { createFileRoute, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { allArticlesQuery, CATEGORIES } from "@/lib/news";
import { NewsCard } from "@/components/site/NewsCard";

export const Route = createFileRoute("/category/$slug")({
  loader: async ({ context, params }) => {
    const cat = CATEGORIES.find((c) => c.slug === params.slug);
    if (!cat) throw notFound();
    await context.queryClient.ensureQueryData(allArticlesQuery());
    return { name: cat.bn };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.name ?? "বিভাগ"} | দেশচিত্র` },
      { name: "description", content: `${loaderData?.name ?? ""} বিভাগের সর্বশেষ খবর — দেশচিত্র।` },
      { property: "og:title", content: `${loaderData?.name ?? "বিভাগ"} | দেশচিত্র` },
      { property: "og:description", content: "দেশচিত্রের সর্বশেষ খবর।" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CategoryPage,
  errorComponent: () => <p className="p-10 text-center">লোড করা যায়নি।</p>,
  notFoundComponent: () => <p className="p-10 text-center">এই বিভাগ পাওয়া যায়নি।</p>,
});

function CategoryPage() {
  const { slug } = Route.useParams();
  const { name } = Route.useLoaderData();
  const { data } = useSuspenseQuery(allArticlesQuery());
  const items = slug === "latest" ? data : slug === "video" ? data.filter((a) => a.youtube_url || a.facebook_url) : data.filter((a) => a.category === slug);
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="mb-8 border-l-4 border-primary pl-3 text-3xl font-bold text-headline">{name}</h1>
      {items.length === 0 ? <p className="text-muted-foreground">এখনো কোনো খবর নেই।</p> : (
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((a) => <NewsCard key={a.id} a={a} showCategory={slug === "latest"} />)}
        </div>
      )}
    </div>
  );
}
