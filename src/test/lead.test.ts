import { describe, expect, it } from "vitest";
import { pickLead } from "@/lib/news";

describe("pickLead", () => {
  it("shows the newest post on top", () => {
    expect(pickLead([{ id: "new", show_on_top: true }, { id: "old", show_on_top: true }])?.id).toBe("new");
  });
  it("skips a post the admin hid from the top", () => {
    expect(pickLead([{ id: "new", show_on_top: false }, { id: "old", show_on_top: true }])?.id).toBe("old");
  });
});

import { facebookEmbed } from "@/lib/news";
describe("facebookEmbed", () => {
  it("accepts a Facebook video link", () => {
    expect(facebookEmbed("https://www.facebook.com/deshchitro/videos/123")).toContain("plugins/video.php");
  });
  it("rejects a non-Facebook link", () => {
    expect(facebookEmbed("https://youtube.com/watch?v=abc")).toBeNull();
  });
});

import { latestHeadlines } from "@/lib/news";
describe("latestHeadlines", () => {
  it("shows the 5 newest posts", () => {
    expect(latestHeadlines([1, 2, 3, 4, 5, 6, 7])).toEqual([1, 2, 3, 4, 5]);
  });
});
