import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Play } from "lucide-react";
import { articleImage, youtubeId, type Article } from "@/lib/news";

export function VideoSection({ articles }: { articles: Article[] }) {
  const videos = articles.flatMap((a) => {
    const vid = youtubeId(a.youtube_url);
    return vid ? [{ vid, a }] : [];
  }).slice(0, 5);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const active = videos.find((v) => v.vid === activeId) ?? videos[0];
  if (!active) return null;
  return (
    <section className="mt-12 bg-ink py-10 text-ink-foreground">
      <div className="mx-auto max-w-7xl px-4">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="flex items-center gap-3 text-2xl font-bold"><span className="h-3 w-3 animate-pulse rounded-full bg-primary" />ভিডিও নিউজ / ইউটিউব লাইভ</h2>
          <Link to="/category/$slug" params={{ slug: "video" }} className="text-sm font-semibold text-primary hover:underline">সব ভিডিও →</Link>
        </div>
        <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
          <div>
            <div className="aspect-video overflow-hidden rounded-sm bg-ink-muted">
              {playing ? (
                <iframe className="h-full w-full" src={`https://www.youtube.com/embed/${active.vid}?autoplay=1`} title={active.a.title} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
              ) : (
                <button onClick={() => setPlaying(true)} className="group relative h-full w-full" aria-label={`চালান: ${active.a.title}`}>
                  <img src={articleImage(active.a)} alt="" loading="lazy" className="h-full w-full object-cover opacity-80" />
                  <span className="absolute inset-0 grid place-items-center"><span className="grid h-16 w-16 place-items-center rounded-full bg-primary transition-transform group-hover:scale-110"><Play className="h-7 w-7 fill-current" /></span></span>
                </button>
              )}
            </div>
            <Link to="/article/$id" params={{ id: active.a.id }} className="mt-3 block text-xl font-semibold hover:text-primary">{active.a.title}</Link>
          </div>
          <div className="flex flex-col gap-3">
            {videos.map((v) => (
              <button key={v.a.id} onClick={() => { setActiveId(v.vid); setPlaying(true); }} className={`grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-sm p-2 text-left hover:bg-ink-muted ${v.vid === active.vid ? "bg-ink-muted" : ""}`}>
                <img src={articleImage(v.a)} alt="" loading="lazy" className="h-16 w-28 shrink-0 rounded-sm object-cover" />
                <span className="line-clamp-2 font-medium">{v.a.title}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
