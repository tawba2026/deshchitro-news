import { describe, expect, it } from "vitest";
import { newsSearchFilters, searchArticlesQuery } from "@/lib/news";

describe("news search rules", () => {
  it("searches a single character across title, summary and body", () => {
    const filter = newsSearchFilters("শ")[0];
    expect(filter).toContain('title.ilike."%শ%",summary.ilike."%শ%",body.ilike."%শ%"');
    expect(filter).not.toContain("id.not.is.null");
  });
  it("matches a Bangla category even when not in the article title", () => {
    expect(newsSearchFilters("খেলাধুলা")[0]).toContain("category.eq.sports");
  });
  it("matches English category plus news", () => {
    const filters = newsSearchFilters("Sports news");
    expect(filters).toHaveLength(1);
    expect(filters[0]).toContain("category.eq.sports");
  });
  it("matches transliterated category names", () => {
    expect(newsSearchFilters("khela news")[0]).toContain("category.eq.sports");
  });
  it("requires each meaningful word in a multiword search", () => {
    expect(newsSearchFilters("শীত বাংলাদেশ")).toHaveLength(2);
  });
  it("includes both video link types for video category searches", () => {
    expect(newsSearchFilters("ভিডিও")[0]).toContain('youtube_url.neq."",facebook_url.neq.""');
  });
  it("treats filter punctuation and wildcard characters as literal text", () => {
    const filter = newsSearchFilters('a%,_"')[0];
    expect(filter).toContain('title.ilike."%a\\\\%,\\\\_\\"%"');
    expect(filter).not.toContain("category.eq.");
  });
  it("returns no results for an empty search without requesting articles", async () => {
    const opts = searchArticlesQuery(" ");
    expect(await (opts.queryFn as Function)({ signal: new AbortController().signal })).toEqual({ items: [], total: 0 });
  });
});