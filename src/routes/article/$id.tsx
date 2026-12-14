import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Facebook, Link2, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { allArticlesQuery, articleImage, articleQuery, categoryName, formatBnDate, youtubeId, facebookEmbed } from "@/lib/news";
import { NewsCard } from "@/components/site/NewsCard";

export const Route = createFileRoute("/article/$id")({
  loader: async ({ context, params }) => {
    const a = await context.queryClient.ensureQueryData(articleQuery(params.id));
    if (!a) throw notFound();
    await context.queryClient.ensureQueryData(allArticlesQuery());
    return { title: a.title, summary: a.summary };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.title} | দেশচিত্র` },
          { name: "description", content: loaderData.summary },
          { property: "og:title", content: loaderData.title },
          { property: "og:description", content: loaderData.summary },
          { property: "og:type", content: "article" },
          { name: "twitter:card", content: "summary_large_image" },
        ]
      : [{ title: "খবর | দেশচিত্র" }, { name: "robots", content: "noindex" }],
  }),
  component: ArticlePage,
  errorComponent: () => <p className="p-10 text-center">খবরটি লোড করা যায়নি।</p>,
  notFoundComponent: () => <p className="p-10 text-center">খবরটি পাওয়া যায়নি।</p>,
});

function ArticlePage() {
  const { id } = Route.useParams();
  const { data: a } = useSuspenseQuery(articleQuery(id));
  const { data: all } = useSuspenseQuery(allArticlesQuery());
  const [url, setUrl] = useState("");
  useEffect(() => setUrl(window.location.href), [id]);
  if (!a) return null;
  const related = all.filter((x) => x.category === a.category && x.id !== a.id).slice(0, 4);
  const more = related.length < 4 ? [...related, ...all.filter((x) => x.id !== a.id && !related.includes(x)).slice(0, 4 - related.length)] : related;
  const enc = encodeURIComponent(url);
  const share = "inline-flex items-center gap-2 rounded-sm px-3 py-2 text-sm font-semibold";
  return (
    <article className="mx-auto max-w-7xl px-4 py-8">
      <div className="mx-auto max-w-3xl">
        <Link to="/category/$slug" params={{ slug: a.category }} className="text-sm font-bold text-primary">{categoryName(a.category)}</Link>
        <h1 className="mt-2 text-3xl font-bold leading-tight text-headline md:text-4xl">{a.title}</h1>
        <p className="mt-3 text-lg text-muted-foreground">{a.summary}</p>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-y border-border py-3">
          <div className="text-sm">
            <p className="font-semibold text-headline">{a.reporter}</p>
            <p className="text-muted-foreground">প্রকাশ: {formatBnDate(a.created_at)}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a className={`${share} bg-secondary hover:bg-primary hover:text-primary-foreground`} href={`https://www.facebook.com/sharer/sharer.php?u=${enc}`} target="_blank" rel="noreferrer"><Facebook className="h-4 w-4" />Facebook</a>
            <a className={`${share} bg-secondary hover:bg-primary hover:text-primary-foreground`} href={`https://wa.me/?text=${encodeURIComponent(a.title)}%20${enc}`} target="_blank" rel="noreferrer"><MessageCircle className="h-4 w-4" />WhatsApp</a>
            <button className={`${share} bg-secondary hover:bg-primary hover:text-primary-foreground`} onClick={() => { void navigator.clipboard.writeText(url); toast.success("লিংক কপি হয়েছে"); }}><Link2 className="h-4 w-4" />লিংক কপি</button>
          </div>
        </div>
        {youtubeId(a.youtube_url) ? (
          <div className="mt-6 aspect-video overflow-hidden rounded-sm bg-ink">
            <iframe className="h-full w-full" src={`https://www.youtube.com/embed/${youtubeId(a.youtube_url) ?? ""}`} title={a.title} allow="encrypted-media; picture-in-picture" allowFullScreen />
          </div>
        ) : facebookEmbed(a.facebook_url) ? (
          <div className="mt-6 aspect-video overflow-hidden rounded-sm bg-ink">
            <iframe className="h-full w-full" src={facebookEmbed(a.facebook_url) ?? ""} title={a.title} allow="encrypted-media; picture-in-picture; clipboard-write" allowFullScreen />
          </div>
        ) : null}
        {a.image_url && !youtubeId(a.youtube_url) && !facebookEmbed(a.facebook_url) && (
          <figure className="mt-6">
            <img src={a.image_url} alt={a.image_caption} fetchPriority="high" className="w-full rounded-sm object-cover" />
            {a.image_caption && <figcaption className="mt-2 text-sm text-muted-foreground">{a.image_caption}</figcaption>}
          </figure>
        )}
        <div className="article-body mt-8 text-foreground" dangerouslySetInnerHTML={{ __html: a.body }} />
      </div>
      {more.length > 0 && (
        <section className="mt-14 border-t-4 border-primary pt-6">
          <h2 className="mb-6 text-2xl font-bold text-headline">আরও পড়ুন</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{more.map((x) => <NewsCard key={x.id} a={x} />)}</div>
        </section>
      )}
    </article>
  );
}
