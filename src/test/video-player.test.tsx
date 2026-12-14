import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NewsVideoPlayer } from "@/components/site/NewsVideoPlayer";
import { youtubePlayerVars, type YouTubeOptions } from "@/lib/youtube-player";

const mock = vi.hoisted(() => ({
  options: null as YouTubeOptions | null,
  playVideo: vi.fn(), pauseVideo: vi.fn(), mute: vi.fn(), unMute: vi.fn(),
  seekTo: vi.fn(), getCurrentTime: vi.fn(() => 10), getDuration: vi.fn(() => 100), destroy: vi.fn(),
}));
vi.mock("@/lib/youtube-player", async (original) => ({
  ...await original<typeof import("@/lib/youtube-player")>(),
  loadYouTubeAPI: vi.fn(async () => ({
    Player: class {
      constructor(_element: HTMLElement, options: YouTubeOptions) {
        mock.options = options;
        queueMicrotask(() => options.events.onReady({ target: mock }));
        return mock;
      }
    },
  })),
}));

beforeEach(() => { vi.clearAllMocks(); mock.options = null; });
afterEach(cleanup);
function show() { render(<NewsVideoPlayer videoId="abcdefghijk" title="পরীক্ষার খবর" poster="https://example.com/poster.jpg" />); }
async function start() {
  fireEvent.click(screen.getByRole("button", { name: "চালান: পরীক্ষার খবর" }));
  await waitFor(() => expect(mock.playVideo).toHaveBeenCalled());
}

describe("news video playback", () => {
  it("waits for the visitor before loading YouTube", () => {
    show();
    expect(mock.options).toBeNull();
  });
  it("uses site controls and disables the embedded controls without enabling a playlist", () => {
    expect(youtubePlayerVars("https://example.com")).toMatchObject({ controls: 0, rel: 0, fs: 0 });
    expect(youtubePlayerVars("https://example.com")).not.toHaveProperty("list");
  });
  it("pauses and resumes through site buttons", async () => {
    show(); await start();
    act(() => mock.options?.events.onStateChange({ data: 1 }));
    fireEvent.click(screen.getByRole("button", { name: "বিরতি" }));
    expect(mock.pauseVideo).toHaveBeenCalledOnce();
    act(() => mock.options?.events.onStateChange({ data: 2 }));
    fireEvent.click(screen.getByRole("button", { name: "ভিডিও চালান" }));
    expect(mock.playVideo).toHaveBeenCalledTimes(2);
  });
  it("returns to the same thumbnail on finish and destroys the old player", async () => {
    show(); await start();
    act(() => mock.options?.events.onStateChange({ data: 0 }));
    expect(screen.getByRole("button", { name: "আবার চালান: পরীক্ষার খবর" })).toBeVisible();
    expect(mock.destroy).toHaveBeenCalledOnce();
    expect(mock.playVideo).toHaveBeenCalledOnce();
  });
  it("mutes and unmutes with the site buttons", async () => {
    show(); await start();
    fireEvent.click(screen.getByRole("button", { name: "শব্দ বন্ধ করুন" }));
    expect(mock.mute).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: "শব্দ চালু করুন" }));
    expect(mock.unMute).toHaveBeenCalledOnce();
  });
  it("returns to a retryable thumbnail when YouTube rejects the video", async () => {
    show(); await start();
    act(() => mock.options?.events.onError());
    expect(screen.getByRole("alert")).toBeVisible();
    expect(screen.getByRole("button", { name: "চালান: পরীক্ষার খবর" })).toBeEnabled();
    expect(mock.destroy).toHaveBeenCalledOnce();
  });
});