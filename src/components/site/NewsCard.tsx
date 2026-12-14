import { Link } from "@tanstack/react-router";
import { Play } from "lucide-react";
import { articleImage, categoryName, timeAgo, type Article } from "@/lib/news";

type Variant = "card" | "row" | "compact";

export function NewsCard({ a, variant = "card", showCategory = false }: { a: Article; variant?: Variant; showCategory?: boolean }) {
  if (variant === "row") {
    return (
      <Link to="/article/$id" params={{ id: a.id }} className="group grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-3">
        <div className="min-w-0">
          <h3 className="line-clamp-3 font-semibold leading-snug text-headline group-hover:text-primary">{a.title}</h3>
          <p className="mt-1 text-xs text-muted-foreground">{timeAgo(a.created_at)}</p>
        </div>
        <img src={articleImage(a)} alt="" loading="lazy" className="h-16 w-24 shrink-0 rounded-sm object-cover" />
      </Link>
    );
  }
  if (variant === "compact") {
    return (
      <Link to="/article/$id" params={{ id: a.id }} className="group block py-2">
        <h3 className="line-clamp-2 font-medium leading-snug text-headline group-hover:text-primary">{a.title}</h3>
      </Link>
    );
  }
  return (
    <Link to="/article/$id" params={{ id: a.id }} className="group block">
      <div className="relative aspect-[16/10] overflow-hidden rounded-sm bg-muted">
        {(a.youtube_url || a.facebook_url) && <span className="absolute left-2 top-2 z-10 grid h-8 w-8 place-items-center rounded-full bg-primary text-primary-foreground"><Play className="h-4 w-4 fill-current" /></span>}
        <img src={articleImage(a)} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
      </div>
      {showCategory && <p className="mt-2 text-xs font-semibold text-primary">{categoryName(a.category)}</p>}
      <h3 className="mt-2 line-clamp-3 text-lg font-bold leading-snug text-headline group-hover:text-primary">{a.title}</h3>
      <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{a.summary}</p>
      <p className="mt-2 text-xs text-muted-foreground">{timeAgo(a.created_at)}</p>
    </Link>
  );
}
