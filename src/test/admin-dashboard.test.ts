import { describe, expect, it } from "vitest";
import { buildAdminDashboardMetrics, parseArticleBackup } from "@/lib/admin-dashboard";

describe("admin dashboard metrics", () => {
  it("calculates real article, video, breaking, view and seven-day publishing totals", () => {
    const now = new Date("2026-12-17T06:00:00.000Z");
    const metrics = buildAdminDashboardMetrics(
      [
        {
          id: "1",
          title: "প্রথম খবর",
          category: "bangladesh",
          created_at: "2026-12-17T06:10:00.000Z",
          views: 12,
          is_breaking: true,
          youtube_url: "https://youtube.com/watch?v=abcdefghijk",
          facebook_url: "",
        },
        {
          id: "2",
          title: "ভিডিও খবর",
          category: "sports",
          created_at: "2026-12-16T06:00:00.000Z",
          views: 5,
          is_breaking: false,
          youtube_url: "",
          facebook_url: "https://facebook.com/video",
        },
        {
          id: "3",
          title: "পুরোনো খবর",
          category: "opinion",
          created_at: "2026-12-01T00:00:00.000Z",
          views: 8,
          is_breaking: false,
          youtube_url: "",
          facebook_url: "",
        },
      ],
      now,
    );

    expect(metrics).toMatchObject({
      articleCount: 3,
      videoCount: 2,
      breakingCount: 1,
      viewCount: 25,
    });
    expect(metrics.publishingByDay).toHaveLength(7);
    expect(metrics.publishingByDay.at(-1)?.count).toBe(1);
    expect(metrics.publishingByDay.at(-2)?.count).toBe(1);
    expect(metrics.categoryCounts).toEqual([
      { slug: "bangladesh", count: 1 },
      { slug: "sports", count: 1 },
      { slug: "opinion", count: 1 },
    ]);
    expect(metrics.topReadArticles[0]).toMatchObject({ id: "1", views: 12 });
  });

  it("rejects malformed article backups before restore", () => {
    expect(() =>
      parseArticleBackup({ version: 1, exportedAt: "now", articles: [{ id: "1" }] }),
    ).toThrow("article backup format");
  });

  it("accepts a complete article backup", () => {
    const article = {
      id: "article-1",
      title: "খবর",
      summary: "সংক্ষিপ্তসার",
      category: "bangladesh",
      image_url: "",
      reporter: "নিজস্ব প্রতিবেদক",
      is_breaking: false,
      is_lead: false,
      views: 3,
      created_at: "2026-12-17T06:00:00.000Z",
      image_caption: "",
      body: "<p>খবরের লেখা</p>",
      updated_at: "2026-12-17T06:00:00.000Z",
      youtube_url: "",
      show_on_top: true,
      facebook_url: "",
    };
    expect(
      parseArticleBackup({
        version: 1,
        exportedAt: "2026-12-17T06:00:00.000Z",
        articles: [article],
      }),
    ).toEqual([article]);
  });
});
