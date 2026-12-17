import type { MouseEventHandler, ReactNode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NewsSearch } from "@/components/site/NewsSearch";

vi.mock("@tanstack/react-query", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@tanstack/react-query")>()),
  useQuery: () => ({
    data: {
      items: [
        {
          id: "article-1",
          title: "পরীক্ষার খবর",
          category: "bangladesh",
          image_url: "https://example.com/news.jpg",
          youtube_url: "",
        },
      ],
      total: 1,
    },
    isPending: false,
    isError: false,
  }),
}));

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    children,
    onClick,
  }: {
    children: ReactNode;
    onClick?: MouseEventHandler<HTMLAnchorElement>;
  }) => (
    <a href="#" onClick={onClick}>
      {children}
    </a>
  ),
  useSearch: () => ({}),
  useNavigate: () => vi.fn(),
  useHydrated: () => true,
}));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("news search suggestions", () => {
  it("shows each result image alongside its headline", async () => {
    vi.useFakeTimers();
    const { container } = render(<NewsSearch />);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "খবর" } });

    await act(async () => {
      vi.advanceTimersByTime(250);
    });

    expect(screen.getByText("পরীক্ষার খবর")).toBeVisible();
    expect(container.querySelector("img")).toHaveAttribute("src", "https://example.com/news.jpg");
  });
});
