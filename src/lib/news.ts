import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Article = Tables<"articles">;

export const SITE_NAME = "দেশচিত্র";
export const SITE_NAME_EN = "DeshChitro";

export const CATEGORIES = [
  { slug: "latest", bn: "সর্বশেষ", en: "Latest" },
  { slug: "bangladesh", bn: "বাংলাদেশ", en: "Bangladesh" },
  { slug: "politics", bn: "রাজনীতি", en: "Politics" },
  { slug: "international", bn: "আন্তর্জাতিক", en: "International" },
  { slug: "sports", bn: "খেলাধুলা", en: "Sports" },
  { slug: "entertainment", bn: "বিনোদন", en: "Entertainment" },
  { slug: "tech", bn: "প্রযুক্তি", en: "Tech" },
  { slug: "opinion", bn: "মতামত", en: "Opinion" },
  { slug: "video", bn: "ভিডিও", en: "Video" },
] as const;

export const EDITABLE_CATEGORIES = CATEGORIES.filter((c) => c.slug !== "latest" && c.slug !== "video");

export function categoryName(slug: string): string {
  return CATEGORIES.find((c) => c.slug === slug)?.bn ?? slug;
}

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
export function toBn(n: number | string): string {
  return String(n).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function timeAgo(iso: string, now: number = Date.now()): string {
  const diff = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 1000));
  if (diff < 60) return "এইমাত্র";
  const m = Math.floor(diff / 60);
  if (m < 60) return `${toBn(m)} মিনিট আগে`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${toBn(h)} ঘণ্টা আগে`;
  const d = Math.floor(h / 24);
  return `${toBn(d)} দিন আগে`;
}

export function formatBnDate(iso: string | Date): string {
  return new Intl.DateTimeFormat("bn-BD", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Dhaka",
  }).format(new Date(iso));
}

export const ARTICLE_LIST_COLUMNS =
  "id,title,summary,category,image_url,reporter,is_breaking,is_lead,views,created_at,image_caption,body,updated_at,youtube_url,show_on_top,facebook_url";

export const allArticlesQuery = () =>
  queryOptions({
    queryKey: ["articles", "all"],
    queryFn: async (): Promise<Article[]> => {
      const { data, error } = await supabase
        .from("articles")
        .select(ARTICLE_LIST_COLUMNS)
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw new Error(error.message);
      return data;
    },
  });

const SEARCH_ALIASES: Record<string, string[]> = {
  bangladesh: ["bangla", "বাংলাদেশের", "দেশ"],
  politics: ["political", "rajniti", "রাজনৈতিক"],
  international: ["world", "বিশ্ব", "আন্তর্জাতিকের"],
  sports: ["sport", "khela", "khelar", "খেলা", "খেলার", "স্পোর্টস"],
  entertainment: ["binodon", "বিনোদনের"],
  tech: ["technology", "প্রযুক্তির"],
  opinion: ["মতামতের"],
  video: ["ভিডিওর"],
};

/** Each word must match text or a category; generic 'news' does not block category searches. */
export function newsSearchFilters(raw: string): string[] {
  const words = raw.normalize("NFC").toLowerCase().trim().split(/\s+/).filter(Boolean);
  const meaningful = words.filter((w) => !["news", "নিউজ", "খবর", "সংবাদ"].includes(w));
  return (meaningful.length ? meaningful : words).map((word) => {
    // Quote PostgREST values and escape SQL wildcard characters: punctuation stays literal.
    const pattern = `%${word.replace(/[\\%_]/g, "\\$&")}%`;
    const quoted = `"${pattern.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
    const conditions = ["title", "summary", "body"].map((field) => `${field}.ilike.${quoted}`);
    for (const c of CATEGORIES) {
      if (![c.bn, c.en.toLowerCase(), c.slug, ...(SEARCH_ALIASES[c.slug] ?? [])].some((name) => name.includes(word))) continue;
      if (c.slug === "latest") {
        if ([c.bn, c.en.toLowerCase(), c.slug].includes(word)) return "id.not.is.null";
        continue;
      }
      if (c.slug === "video") conditions.push('youtube_url.neq.""', 'facebook_url.neq.""');
      else conditions.push(`category.eq.${c.slug}`);
    }
    return conditions.join(",");
  });
}

export const searchArticlesQuery = (q: string, page = 1, pageSize = 24) =>
  queryOptions({
    queryKey: ["articles", "search", q.normalize("NFC").trim().toLowerCase(), page, pageSize],
    staleTime: 30_000,
    queryFn: async ({ signal }): Promise<{ items: Article[]; total: number }> => {
      if (!q.trim()) return { items: [], total: 0 };
      let query = supabase.from("articles").select(ARTICLE_LIST_COLUMNS, { count: "exact" });
      for (const filter of newsSearchFilters(q)) query = query.or(filter);
      const start = (Math.max(1, page) - 1) * pageSize;
      const { data, count, error } = await query.order("created_at", { ascending: false })
        .range(start, start + pageSize - 1).abortSignal(signal);
      if (error) throw new Error(error.message);
      return { items: data ?? [], total: count ?? 0 };
    },
  });

export const articleQuery = (id: string) =>
  queryOptions({
    queryKey: ["articles", "one", id],
    queryFn: async (): Promise<Article | null> => {
      const { data, error } = await supabase.from("articles").select("*").eq("id", id).maybeSingle();
      if (error) throw new Error(error.message);
      return data;
    },
  });

export function youtubeId(url: string): string | null {
  const m = url.trim().match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return m?.[1] ?? null;
}

export function articleImage(a: Pick<Article, "image_url" | "youtube_url">): string {
  if (a.image_url) return a.image_url;
  const id = youtubeId(a.youtube_url);
  return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : "";
}

export function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

/** Top-of-homepage story: the newest article whose "show on top" is on (list is newest first). */
export function pickLead<T extends Pick<Article, "show_on_top">>(newestFirst: T[]): T | undefined {
  return newestFirst.find((a) => a.show_on_top);
}

/** Embed URL for a Facebook video/reel link, or null when the link is not a Facebook video. */
export function facebookEmbed(url: string): string | null {
  const u = url.trim();
  if (!/^https?:\/\/(www\.|m\.|web\.)?(facebook\.com|fb\.watch)\//i.test(u)) return null;
  return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(u)}&show_text=false`;
}

/** Headline bar under the header: always the 5 newest posts (list is newest first). */
export function latestHeadlines<T>(newestFirst: T[]): T[] {
  return newestFirst.slice(0, 5);
}
