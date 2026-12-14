import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { toBn, type Article } from "@/lib/news";

export function SidebarTabs({ articles }: { articles: Article[] }) {
  const [tab, setTab] = useState<"read" | "latest">("read");
  const list = tab === "read" ? [...articles].sort((a, b) => b.views - a.views).slice(0, 6) : articles.slice(0, 6);
  return (
    <div className="border border-border">
      <div role="tablist" className="grid grid-cols-2">
        {(
          [
            ["read", "সর্বাধিক পঠিত"],
            ["latest", "সর্বশেষ"],
          ] as const
        ).map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`py-3 font-bold ${tab === k ? "bg-primary text-primary-foreground" : "bg-secondary text-headline"}`}>
            {label}
          </button>
        ))}
      </div>
      <ol className="divide-y divide-border px-4">
        {list.map((a, i) => (
          <li key={a.id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 py-3">
            <span className="text-3xl font-bold leading-none text-primary/40">{toBn(i + 1)}</span>
            <Link to="/article/$id" params={{ id: a.id }} className="line-clamp-3 font-medium leading-snug text-headline hover:text-primary">{a.title}</Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
