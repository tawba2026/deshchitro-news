import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { ARTICLE_LIST_COLUMNS, type Article } from "@/lib/news";

type ArticleMetricsRow = Pick<
  Article,
  | "id"
  | "title"
  | "category"
  | "created_at"
  | "views"
  | "is_breaking"
  | "youtube_url"
  | "facebook_url"
>;

export type AdminDashboardMetrics = {
  articleCount: number;
  videoCount: number;
  breakingCount: number;
  viewCount: number;
  publishingByDay: { key: string; label: string; count: number }[];
  categoryCounts: { slug: string; count: number }[];
  topReadArticles: { id: string; title: string; category: string; views: number }[];
};

export const ADMIN_ARTICLE_PAGE_SIZE = 20;

const ArticleBackupRow = z.object({
  id: z.string().min(1),
  title: z.string(),
  summary: z.string(),
  category: z.string(),
  image_url: z.string(),
  reporter: z.string(),
  is_breaking: z.boolean(),
  is_lead: z.boolean(),
  views: z.number().int().nonnegative(),
  created_at: z.string(),
  image_caption: z.string(),
  body: z.string(),
  updated_at: z.string(),
  youtube_url: z.string(),
  show_on_top: z.boolean(),
  facebook_url: z.string(),
});

const ArticleBackup = z.object({
  version: z.literal(1),
  exportedAt: z.string(),
  articles: z.array(ArticleBackupRow),
});

export function parseArticleBackup(data: unknown): Article[] {
  const parsed = ArticleBackup.safeParse(data);
  if (!parsed.success) throw new Error("এই JSON ফাইলটি দেশচিত্র article backup format নয়।");
  if (
    new Set(parsed.data.articles.map((article) => article.id)).size !== parsed.data.articles.length
  ) {
    throw new Error("Backup ফাইলে একই ID-র একাধিক খবর আছে।");
  }
  return parsed.data.articles;
}

const dhakaDateParts = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Dhaka",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function dhakaCalendarDate(date: Date) {
  const parts = dhakaDateParts.formatToParts(date);
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;
  if (!year || !month || !day) throw new Error("Could not read the Dhaka calendar date.");
  return { year: Number(year), month: Number(month), day: Number(day) };
}

function dayKey(date: Date): string {
  const { year, month, day } = dhakaCalendarDate(date);
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function buildAdminDashboardMetrics(
  rows: ArticleMetricsRow[],
  now = new Date(),
): AdminDashboardMetrics {
  const { year, month, day } = dhakaCalendarDate(now);
  const dates = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(Date.UTC(year, month - 1, day - 6 + index, 12));
    const key = date.toISOString().slice(0, 10);
    return {
      key,
      label: new Intl.DateTimeFormat("bn-BD", {
        timeZone: "UTC",
        day: "numeric",
        month: "short",
      }).format(date),
      count: 0,
    };
  });
  const countsByDay = new Map(dates.map((item) => [item.key, item]));
  const categories = new Map<string, number>();

  for (const row of rows) {
    const count = countsByDay.get(dayKey(new Date(row.created_at)));
    if (count) count.count += 1;
    categories.set(row.category, (categories.get(row.category) ?? 0) + 1);
  }

  return {
    articleCount: rows.length,
    videoCount: rows.filter((row) => row.youtube_url || row.facebook_url).length,
    breakingCount: rows.filter((row) => row.is_breaking).length,
    viewCount: rows.reduce((total, row) => total + row.views, 0),
    publishingByDay: dates,
    categoryCounts: [...categories].map(([slug, count]) => ({ slug, count })),
    topReadArticles: [...rows]
      .sort((a, b) => b.views - a.views)
      .slice(0, 5)
      .map(({ id, title, category, views }) => ({ id, title, category, views })),
  };
}

export const adminDashboardMetricsQuery = () =>
  queryOptions({
    queryKey: ["admin", "dashboard-metrics"],
    staleTime: 30_000,
    queryFn: async ({ signal }): Promise<AdminDashboardMetrics> => {
      const rows: ArticleMetricsRow[] = [];
      const pageSize = 500;
      let start = 0;

      while (true) {
        const { data, error } = await supabase
          .from("articles")
          .select("id,title,category,created_at,views,is_breaking,youtube_url,facebook_url")
          .order("created_at", { ascending: false })
          .order("id", { ascending: false })
          .range(start, start + pageSize - 1)
          .abortSignal(signal);

        if (error) throw new Error(error.message);
        rows.push(...(data ?? []));
        if (!data || data.length < pageSize) break;
        start += pageSize;
      }

      return buildAdminDashboardMetrics(rows);
    },
  });

export const adminArticlesPageQuery = (
  page: number,
  search: string,
  source: "all" | "video" | "youtube" = "all",
  category = "",
) =>
  queryOptions({
    queryKey: [
      "admin",
      "articles",
      search.normalize("NFC").trim().toLowerCase(),
      source,
      category,
      page,
    ],
    staleTime: 15_000,
    queryFn: async ({ signal }): Promise<{ items: Article[]; total: number }> => {
      const currentPage = Math.max(1, page);
      const trimmedSearch = search.normalize("NFC").trim();
      let query = supabase.from("articles").select(ARTICLE_LIST_COLUMNS, { count: "exact" });

      if (trimmedSearch) {
        const pattern = `%${trimmedSearch.replace(/[\\%_]/g, "\\$&")}%`;
        query = query.ilike("title", pattern);
      }
      if (source === "video") query = query.or('youtube_url.neq."",facebook_url.neq.""');
      if (source === "youtube") query = query.neq("youtube_url", "");
      if (category) query = query.eq("category", category);

      const start = (currentPage - 1) * ADMIN_ARTICLE_PAGE_SIZE;
      const { data, count, error } = await query
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(start, start + ADMIN_ARTICLE_PAGE_SIZE - 1)
        .abortSignal(signal);

      if (error) throw new Error(error.message);
      return { items: data ?? [], total: count ?? 0 };
    },
  });
