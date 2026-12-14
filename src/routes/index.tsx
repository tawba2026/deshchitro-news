import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { allArticlesQuery, articleImage, timeAgo, type Article } from "@/lib/news";
import { NewsCard } from "@/components/site/NewsCard";
import { SidebarTabs } from "@/components/site/SidebarTabs";
import { VideoSection } from "@/components/site/VideoSection";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "দেশচিত্র | DeshChitro — সর্বশেষ বাংলা সংবাদ" },
      { name: "description", content: "বাংলাদেশ, রাজনীতি, আন্তর্জাতিক, খেলা, বিনোদন ও প্রযুক্তির সর্বশেষ খবর পড়ুন দেশচিত্রে।" },
      { property: "og:title", content: "দেশচিত্র | DeshChitro" },
      { property: "og:description", content: "বাংলাদেশ ও বিশ্বের সর্বশেষ খবর।" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(allArticlesQuery()),
  component: Index,
  errorComponent: () => <p className="p-10 text-center">খবর লোড করা যায়নি।</p>,
  notFoundComponent: () => <p className="p-10 text-center">পাওয়া যায়নি।</p>,
});

function SectionHeading({ title, slug }: { title: string; slug: string }) {
  return (
    <div className="mb-5 flex items-center justify-between border-b-2 border-secondary">
      <h2 className="-mb-0.5 border-b-2 border-primary pb-2 text-2xl font-bold text-headline">{title}</h2>
      <Link to="/category/$slug" params={{ slug }} className="text-sm font-semibold text-primary hover:underline">আরও →</Link>
    </div>
  );
}

function Block({ title, slug, items, cols }: { title: string; slug: string; items: Article[]; cols: 3 | 4 }) {
  if (items.length === 0) return null;
  return (
    <section className="mt-12">
      <SectionHeading title={title} slug={slug} />
      <div className={`grid gap-6 sm:grid-cols-2 ${cols === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
        {items.slice(0, cols).map((a) => <NewsCard key={a.id} a={a} />)}
      </div>
    </section>
  );
}

function Index() {
  const { data } = useSuspenseQuery(allArticlesQuery());
  const lead = data.find((a) => a.is_lead) ?? data[0];
  const rest = data.filter((a) => a.id !== lead?.id);
  const by = (c: string) => data.filter((a) => a.category === c);
  return (
    <>
      <div className="mx-auto max-w-7xl px-4 pt-6">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          {lead && (
            <Link to="/article/$id" params={{ id: lead.id }} className="group block">
              <div className="aspect-[16/9] overflow-hidden rounded-sm bg-muted">
                <img src={articleImage(lead)} alt={lead.image_caption} fetchPriority="high" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              </div>
              <h1 className="mt-4 text-3xl font-bold leading-tight text-headline group-hover:text-primary md:text-4xl">{lead.title}</h1>
              <p className="mt-3 text-lg text-muted-foreground">{lead.summary}</p>
              <p className="mt-3 text-sm text-primary">{timeAgo(lead.created_at)}</p>
            </Link>
          )}
          <aside className="divide-y divide-border border-t-4 border-primary">
            {rest.slice(0, 5).map((a) => <NewsCard key={a.id} a={a} variant="row" />)}
          </aside>
        </div>

        <div className="mt-4 grid gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,1fr)]">
          <div>
            <Block title="বাংলাদেশ" slug="bangladesh" items={by("bangladesh")} cols={3} />
            <Block title="রাজনীতি" slug="politics" items={by("politics")} cols={3} />
            <Block title="আন্তর্জাতিক" slug="international" items={by("international")} cols={3} />
          </div>
          <div className="mt-12 lg:sticky lg:top-16 lg:self-start">
            <SidebarTabs articles={data} />
          </div>
        </div>
      </div>
      <VideoSection articles={data} />
      <div className="mx-auto max-w-7xl px-4">
        <Block title="খেলাধুলা" slug="sports" items={by("sports")} cols={4} />
        <Block title="বিনোদন" slug="entertainment" items={by("entertainment")} cols={4} />
        <Block title="প্রযুক্তি" slug="tech" items={by("tech")} cols={4} />
        <Block title="মতামত" slug="opinion" items={by("opinion")} cols={3} />
      </div>
    </>
  );
}
