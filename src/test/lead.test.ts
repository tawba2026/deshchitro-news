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
