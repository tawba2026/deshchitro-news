import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  CirclePlay,
  ExternalLink,
  Eye,
  FilePlus2,
  FileText,
  Image,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Newspaper,
  Pencil,
  Plus,
  Search,
  SearchCheck,
  Settings,
  Sparkles,
  Tag,
  Trash2,
  Users,
  Zap,
} from "lucide-react";
import {
  articleImage,
  categoryName,
  EDITABLE_CATEGORIES,
  timeAgo,
  toBn,
  type Article,
} from "@/lib/news";
import {
  ADMIN_ARTICLE_PAGE_SIZE,
  adminArticlesPageQuery,
  type AdminDashboardMetrics,
} from "@/lib/admin-dashboard";

type AdminSection =
  | "overview"
  | "articles"
  | "videos"
  | "youtube"
  | "categories"
  | "slider"
  | "ads"
  | "users"
  | "seo"
  | "analytics"
  | "backup"
  | "settings";
type CreateKind = "news" | "video";

type AdminDashboardProps = {
  session: Session;
  articles: Article[];
  metrics: AdminDashboardMetrics | undefined;
  articlesLoading: boolean;
  articlesError: boolean;
  metricsError: boolean;
  onRetryArticles: () => void;
  onRetryMetrics: () => void;
  onCreate: (kind: CreateKind) => void;
  onEdit: (article: Article) => void;
  onDelete: (id: string) => void;
  onToggleTop: (article: Article) => void;
  topSaving: boolean;
  onExport: () => void;
  onRestore: (file: File) => void;
  restorePending: boolean;
  onSignOut: () => void;
};

const navigation: { id: AdminSection | "add"; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "overview", label: "ড্যাশবোর্ড", icon: LayoutDashboard },
  { id: "add", label: "নতুন খবর", icon: FilePlus2 },
  { id: "articles", label: "খবর ম্যানেজ", icon: Newspaper },
  { id: "videos", label: "ভিডিও নিউজ", icon: CirclePlay },
  { id: "youtube", label: "YouTube লিংক", icon: CirclePlay },
  { id: "categories", label: "বিভাগ ও ট্যাগ", icon: Tag },
  { id: "slider", label: "স্লাইডার ম্যানেজার", icon: Image },
  { id: "ads", label: "বিজ্ঞাপন", icon: Megaphone },
  { id: "users", label: "ইউজার ও কমেন্ট", icon: Users },
  { id: "seo", label: "SEO সেটিংস", icon: SearchCheck },
  { id: "analytics", label: "অ্যানালিটিক্স", icon: BarChart3 },
  { id: "backup", label: "ব্যাকআপ ও রিস্টোর", icon: FileText },
  { id: "settings", label: "সাইট সেটিংস", icon: Settings },
];

function articleHasVideo(article: Article) {
  return Boolean(article.youtube_url || article.facebook_url);
}

function AdminBrand() {
  return (
    <div className="flex items-center gap-3 px-5 py-5">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary text-white shadow-lg shadow-black/20">
        <CirclePlay className="h-6 w-6 fill-current" />
      </span>
      <div className="leading-tight">
        <p className="font-en text-sm font-bold tracking-tight text-white">DeshChitro</p>
        <p className="font-en text-xs font-bold text-red-400">
          Multimedia <span className="text-base">24</span>
        </p>
        <p className="mt-1 text-[10px] text-emerald-100/70">News · Video · Bangladesh</p>
      </div>
    </div>
  );
}

function MetricCard({
  label,
  value,
  icon: Icon,
  color,
  hint,
}: {
  label: string;
  value: number | undefined;
  icon: typeof FileText;
  color: string;
  hint: string;
}) {
  return (
    <article className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <span className={`grid h-11 w-11 place-items-center rounded-xl text-white ${color}`}>
          <Icon className="h-5 w-5" />
        </span>
        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
          <span className="inline-flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            বাস্তব ডাটা
          </span>
        </span>
      </div>
      <p className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
        {value === undefined ? "—" : toBn(value)}
      </p>
      <div className="mt-1 flex flex-wrap items-baseline justify-between gap-1">
        <p className="text-sm font-medium text-slate-600">{label}</p>
        <p className="text-xs text-slate-400">{hint}</p>
      </div>
    </article>
  );
}

function PublishingChart({ metrics }: { metrics: AdminDashboardMetrics | undefined }) {
  const days = metrics?.publishingByDay ?? [];
  const highest = Math.max(1, ...days.map((day) => day.count));
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-blue-50 text-blue-600">
            <BarChart3 className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-bold text-slate-900">প্রকাশনার চিত্র</h2>
            <p className="text-xs text-slate-500">গত ৭ দিনে প্রকাশিত খবর</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
          <CalendarDays className="h-3.5 w-3.5" /> শেষ ৭ দিন
        </span>
      </div>
      {days.length ? (
        <div
          role="img"
          aria-label="গত সাত দিনে প্রকাশিত খবরের সংখ্যা"
          className="flex h-48 items-end gap-2 border-b border-slate-200 px-1 sm:gap-4"
        >
          {days.map((day) => (
            <div
              key={day.key}
              className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
            >
              <span className="text-xs font-semibold text-slate-600">{toBn(day.count)}</span>
              <div className="flex h-[72%] w-full items-end justify-center">
                <div
                  className="w-full max-w-10 rounded-t-lg bg-gradient-to-t from-blue-600 to-sky-400 transition-all"
                  style={{ height: `${day.count ? Math.max(8, (day.count / highest) * 100) : 3}%` }}
                />
              </div>
              <span className="pb-2 text-[10px] text-slate-500 sm:text-xs">{day.label}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid h-48 place-items-center rounded-xl bg-slate-50 text-sm text-slate-500">
          প্রকাশনার তথ্য লোড হচ্ছে…
        </div>
      )}
      <p className="mt-3 text-xs text-slate-400">
        তথ্য articles টেবিলের প্রকাশের তারিখ থেকে গণনা করা হয়েছে।
      </p>
    </section>
  );
}

function NewsList({
  section,
  category,
  onEdit,
  onDelete,
  onCreate,
}: Pick<AdminDashboardProps, "onEdit" | "onDelete" | "onCreate"> & {
  section: "articles" | "videos" | "youtube";
  category: string;
}) {
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(1);
  const source = section === "videos" ? "video" : section === "youtube" ? "youtube" : "all";
  const result = useQuery(adminArticlesPageQuery(page, filter, source, category));
  const rows = result.data?.items ?? [];
  const total = result.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / ADMIN_ARTICLE_PAGE_SIZE));
  const title = category
    ? `${categoryName(category)} বিভাগের খবর`
    : section === "videos"
      ? "ভিডিও নিউজ"
      : section === "youtube"
        ? "YouTube লিংক"
        : "সব খবর";

  useEffect(() => {
    setPage(1);
  }, [filter, section, category]);
  useEffect(() => {
    if (result.data && page > pageCount) setPage(pageCount);
  }, [page, pageCount, result.data]);

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
      <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{title}</h2>
          <p className="mt-1 text-sm text-slate-500">{toBn(total)}টি খবর পাওয়া গেছে</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="flex h-10 items-center gap-2 rounded-lg border border-slate-200 px-3 focus-within:border-emerald-500">
            <Search className="h-4 w-4 text-slate-400" />
            <input
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              placeholder="শিরোনাম দিয়ে খুঁজুন"
              aria-label="খবরের শিরোনাম দিয়ে খুঁজুন"
              className="w-full bg-transparent text-sm outline-none sm:w-52"
            />
          </label>
          <button
            type="button"
            onClick={() => onCreate(section !== "articles" ? "video" : "news")}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            <Plus className="h-4 w-4" />
            {section !== "articles" ? "ভিডিও যোগ করুন" : "খবর যোগ করুন"}
          </button>
        </div>
      </div>
      {result.isError ? (
        <div
          role="alert"
          className="m-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          খবর লোড করা যায়নি।
          <button
            type="button"
            onClick={() => void result.refetch()}
            className="ml-2 font-semibold underline"
          >
            আবার চেষ্টা করুন
          </button>
        </div>
      ) : result.isPending ? (
        <p role="status" className="p-8 text-center text-sm text-slate-500">
          খবর লোড হচ্ছে…
        </p>
      ) : rows.length ? (
        <>
          <div className="divide-y divide-slate-100">
            {rows.map((article) => (
              <article
                key={article.id}
                className="grid grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-3 px-4 py-4 sm:grid-cols-[76px_minmax(0,1fr)_auto] sm:gap-4 sm:px-5"
              >
                {articleImage(article) ? (
                  <img
                    src={articleImage(article)}
                    alt=""
                    loading="lazy"
                    className="h-14 w-14 rounded-lg object-cover sm:h-16 sm:w-[72px]"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="grid h-14 w-14 place-items-center rounded-lg bg-slate-100 text-slate-400 sm:h-16 sm:w-[72px]"
                  >
                    <FileText className="h-5 w-5" />
                  </span>
                )}
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-900">{article.title}</p>
                  <p className="mt-1 truncate text-xs text-slate-500">
                    {categoryName(article.category)} · {timeAgo(article.created_at)}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {article.is_breaking && (
                      <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-700">
                        ব্রেকিং
                      </span>
                    )}
                    {!article.show_on_top && (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                        শীর্ষে নেই
                      </span>
                    )}
                    {articleHasVideo(article) && (
                      <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-semibold text-violet-700">
                        ভিডিও
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Link
                    to="/article/$id"
                    params={{ id: article.id }}
                    aria-label="খবর দেখুন"
                    className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </Link>
                  <button
                    type="button"
                    aria-label="খবর সম্পাদনা"
                    onClick={() => onEdit(article)}
                    className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-blue-50 hover:text-blue-700"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="খবর মুছুন"
                    onClick={() => {
                      if (window.confirm("খবরটি মুছে ফেলবেন?")) onDelete(article.id);
                    }}
                    className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </article>
            ))}
          </div>
          {pageCount > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4 text-sm">
              <span className="text-slate-500">
                পৃষ্ঠা {toBn(page)} / {toBn(pageCount)}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((current) => current - 1)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium disabled:opacity-40"
                >
                  আগের
                </button>
                <button
                  type="button"
                  disabled={page >= pageCount}
                  onClick={() => setPage((current) => current + 1)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium disabled:opacity-40"
                >
                  পরের
                </button>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="p-10 text-center">
          <Newspaper className="mx-auto h-9 w-9 text-slate-300" />
          <p className="mt-3 font-semibold text-slate-700">
            {section !== "articles" ? "কোনো ভিডিও খবর নেই" : "কোনো খবর পাওয়া যায়নি"}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {filter ? "অন্য শিরোনাম দিয়ে খুঁজুন।" : "প্রথম খবরটি যোগ করে শুরু করুন।"}
          </p>
        </div>
      )}
    </section>
  );
}

function CategoryManager({
  metrics,
  metricsError,
  onRetryMetrics,
  onManageCategory,
}: {
  metrics: AdminDashboardMetrics | undefined;
  metricsError: boolean;
  onRetryMetrics: () => void;
  onManageCategory: (slug: string) => void;
}) {
  const counts = new Map(metrics?.categoryCounts.map(({ slug, count }) => [slug, count]) ?? []);
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
      <div className="mb-5">
        <h2 className="text-xl font-bold text-slate-900">বিভাগ ও ট্যাগ</h2>
        <p className="mt-1 text-sm text-slate-500">প্রতিটি বিভাগে প্রকাশিত খবর দেখুন।</p>
      </div>
      {metricsError && (
        <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">
          বিভাগের হিসাব লোড করা যায়নি।{" "}
          <button type="button" onClick={onRetryMetrics} className="font-semibold underline">
            আবার চেষ্টা করুন
          </button>
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {EDITABLE_CATEGORIES.map((category) => (
          <button
            key={category.slug}
            type="button"
            onClick={() => onManageCategory(category.slug)}
            className="flex items-center justify-between rounded-xl border border-slate-200 p-4 text-left transition hover:border-emerald-300 hover:bg-emerald-50/50"
          >
            <span className="min-w-0">
              <span className="block font-semibold text-slate-900">{category.bn}</span>
              <span className="mt-1 block text-xs text-slate-500">{category.en}</span>
            </span>
            <span className="ml-3 rounded-full bg-slate-100 px-3 py-1 text-sm font-bold text-slate-700">
              {metrics ? toBn(counts.get(category.slug) ?? 0) : "—"}
            </span>
          </button>
        ))}
      </div>
      <p className="mt-5 rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
        বিভাগগুলোর নাম এখন সাইটের বর্তমান configuration থেকে আসে। Admin থেকে নতুন বিভাগ তৈরি বা নাম
        বদলাতে Lovable-এ categories table ও RLS যোগ করতে হবে।
      </p>
    </section>
  );
}

function SliderManager({
  articles,
  loading,
  error,
  onRetry,
  onToggleTop,
  saving,
}: {
  articles: Article[];
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  onToggleTop: (article: Article) => void;
  saving: boolean;
}) {
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
      <div className="border-b border-slate-100 p-5">
        <h2 className="text-xl font-bold text-slate-900">হোমপেজের শীর্ষ সংবাদ</h2>
        <p className="mt-1 text-sm text-slate-500">
          সাইটের বর্তমান show_on_top সেটিংস ব্যবহার করে লিড সংবাদ বাছাই করুন।
        </p>
      </div>
      {error ? (
        <div role="alert" className="p-5 text-sm text-red-700">
          খবর লোড করা যায়নি।{" "}
          <button type="button" onClick={onRetry} className="font-semibold underline">
            আবার চেষ্টা করুন
          </button>
        </div>
      ) : loading ? (
        <p role="status" className="p-6 text-sm text-slate-500">
          খবর লোড হচ্ছে…
        </p>
      ) : (
        <div className="divide-y divide-slate-100">
          {articles.map((article) => (
            <label
              key={article.id}
              className="flex cursor-pointer items-center gap-3 px-5 py-3 hover:bg-slate-50"
            >
              <input
                type="checkbox"
                checked={article.show_on_top}
                disabled={saving}
                onChange={() => onToggleTop(article)}
                className="h-4 w-4 accent-emerald-700"
              />
              {articleImage(article) && (
                <img
                  src={articleImage(article)}
                  alt=""
                  className="h-11 w-14 rounded-md object-cover"
                />
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-slate-800">
                  {article.title}
                </span>
                <span className="mt-1 block text-xs text-slate-500">
                  {categoryName(article.category)} · {timeAgo(article.created_at)}
                </span>
              </span>
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${article.show_on_top ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}
              >
                {article.show_on_top ? "শীর্ষে আছে" : "শীর্ষে নেই"}
              </span>
            </label>
          ))}
          {!articles.length && (
            <p className="p-8 text-center text-sm text-slate-500">কোনো খবর পাওয়া যায়নি।</p>
          )}
        </div>
      )}
      <p className="border-t border-slate-100 p-4 text-xs text-slate-400">
        এখানে সর্বশেষ ২০০টি খবর দেখানো হচ্ছে। এই সাইটে আলাদা slider table নেই; সবচেয়ে নতুন show_on_top
        খবরটি homepage lead হয়।
      </p>
    </section>
  );
}

function AnalyticsPanel({
  metrics,
  error,
  onRetry,
}: {
  metrics: AdminDashboardMetrics | undefined;
  error: boolean;
  onRetry: () => void;
}) {
  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900">অ্যানালিটিক্স</h2>
        <p className="mt-1 text-sm text-slate-500">
          articles টেবিলে সংরক্ষিত বাস্তব পাঠসংখ্যা ও প্রকাশনার তথ্য।
        </p>
      </div>
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
          অ্যানালিটিক্স লোড করা যায়নি।{" "}
          <button type="button" onClick={onRetry} className="font-semibold underline">
            আবার চেষ্টা করুন
          </button>
        </p>
      )}
      <div className="grid gap-5 xl:grid-cols-2">
        <PublishingChart metrics={metrics} />
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <h3 className="font-bold text-slate-900">সবচেয়ে বেশি পঠিত খবর</h3>
          <div className="mt-4 divide-y divide-slate-100">
            {(metrics?.topReadArticles ?? []).map((article, index) => (
              <div key={article.id} className="flex items-center gap-3 py-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-slate-100 text-xs font-bold text-slate-600">
                  {toBn(index + 1)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-slate-800">
                    {article.title}
                  </span>
                  <span className="mt-1 block text-xs text-slate-500">
                    {categoryName(article.category)}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
                  <Eye className="h-3.5 w-3.5" />
                  {toBn(article.views)}
                </span>
              </div>
            ))}
            {!metrics?.topReadArticles.length && (
              <p className="py-6 text-sm text-slate-500">
                {metrics ? "এখনও পাঠসংখ্যার তথ্য নেই।" : "অ্যানালিটিক্স লোড হচ্ছে…"}
              </p>
            )}
          </div>
        </section>
      </div>
      <p className="rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
        Visitor/page-view সময়ভিত্তিক রিপোর্টের জন্য analytics event table নেই। এখানে কেবল সংরক্ষিত
        article views দেখানো হচ্ছে।
      </p>
    </section>
  );
}

function BackupPanel({
  onExport,
  onRestore,
  restorePending,
}: {
  onExport: () => void;
  onRestore: (file: File) => void;
  restorePending: boolean;
}) {
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
      <h2 className="text-xl font-bold text-slate-900">ব্যাকআপ ও রিস্টোর</h2>
      <p className="mt-1 text-sm text-slate-500">
        বর্তমান database থেকে সব news article JSON ফাইলে export করুন।
      </p>
      <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-900">
        এই backup-এ শুধু articles থাকবে; user, comments, image storage বা database schema অন্তর্ভুক্ত নয়।
        রিস্টোর করলে একই ID-র খবর replace হবে, অন্য খবর যোগ হবে। একাধিক batch-এর কোনোটি ব্যর্থ হলে আগের
        batch-এর পরিবর্তন থেকে যেতে পারে।
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onExport}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
        >
          <FileText className="h-4 w-4" />
          Article JSON export
        </button>
        <label
          className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 ${restorePending ? "pointer-events-none opacity-50" : ""}`}
        >
          <ExternalLink className="h-4 w-4" />
          {restorePending ? "রিস্টোর হচ্ছে…" : "Backup restore"}
          <input
            type="file"
            accept="application/json,.json"
            disabled={restorePending}
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) onRestore(file);
              event.target.value = "";
            }}
          />
        </label>
      </div>
    </section>
  );
}

function ModuleSetupNotice({ section }: { section: "ads" | "users" | "seo" | "settings" }) {
  const details = {
    ads: {
      title: "বিজ্ঞাপন ম্যানেজার",
      description:
        "বিজ্ঞাপন তৈরি, placement, schedule ও performance সংরক্ষণের backend table এখনও নেই।",
      requirement: "Lovable-এ advertisements table ও admin-only RLS প্রয়োজন।",
    },
    users: {
      title: "ইউজার ও কমেন্ট",
      description:
        "বর্তমান app-এ comments table নেই এবং browser client থেকে Auth user পরিচালনা করা নিরাপদ নয়।",
      requirement:
        "Comments schema/RLS এবং privileged user management-এর secure server-side support প্রয়োজন।",
    },
    seo: {
      title: "SEO সেটিংস",
      description:
        "প্রতি খবরের title, summary ও image থেকে SEO metadata তৈরি হয়; global SEO configuration সংরক্ষণের table নেই।",
      requirement:
        "Global title, description, social links ও verification values-এর জন্য Lovable-managed site_settings table প্রয়োজন।",
    },
    settings: {
      title: "সাইট সেটিংস",
      description:
        "যোগাযোগের তথ্য, logo, social links ও অন্যান্য global settings সংরক্ষণের backend নেই।",
      requirement: "Lovable-এ site_settings table এবং public-read/admin-write RLS প্রয়োজন।",
    },
  }[section];

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
      <span className="grid h-12 w-12 place-items-center rounded-xl bg-amber-50 text-amber-700">
        <Settings className="h-6 w-6" />
      </span>
      <h2 className="mt-4 text-xl font-bold text-slate-900">{details.title}</h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">{details.description}</p>
      <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-700">
        {details.requirement}
      </p>
      <p className="mt-3 text-xs text-slate-400">
        Backend প্রস্তুত না থাকায় কোনো demo data বা অকার্যকর save control দেখানো হচ্ছে না।
      </p>
    </section>
  );
}

export function AdminDashboard({
  session,
  articles,
  metrics,
  articlesLoading,
  articlesError,
  metricsError,
  onRetryArticles,
  onRetryMetrics,
  onCreate,
  onEdit,
  onDelete,
  onToggleTop,
  topSaving,
  onExport,
  onRestore,
  restorePending,
  onSignOut,
}: AdminDashboardProps) {
  const [section, setSection] = useState<AdminSection>("overview");
  const [categoryFilter, setCategoryFilter] = useState("");
  const accountName =
    typeof session.user.user_metadata["full_name"] === "string"
      ? session.user.user_metadata["full_name"]
      : (session.user.email?.split("@")[0] ?? "অ্যাডমিন");
  const date = new Intl.DateTimeFormat("bn-BD", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  }).format(new Date());
  const latest = articles.slice(0, 4);
  const navClass = (active: boolean) =>
    `flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors md:w-full ${active ? "bg-emerald-700 text-white shadow-sm" : "text-emerald-50/80 hover:bg-white/10 hover:text-white"}`;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 md:flex">
      <aside className="bg-[#063a2b] text-white md:sticky md:top-0 md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col">
        <AdminBrand />
        <div className="mx-3 mb-3 flex items-center gap-3 rounded-xl bg-white/5 p-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-emerald-600 text-sm font-bold uppercase text-white">
            {accountName.slice(0, 1)}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">{accountName}</span>
            <span className="mt-0.5 block text-xs text-emerald-100/70">Administrator</span>
          </span>
          <span className="h-2 w-2 rounded-full bg-emerald-400" aria-label="অনুমোদিত" />
        </div>
        <nav
          aria-label="অ্যাডমিন নেভিগেশন"
          className="flex gap-1 overflow-x-auto px-3 pb-3 md:min-h-0 md:flex-1 md:flex-col md:overflow-y-auto"
        >
          {navigation.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-current={id === section ? "page" : undefined}
              onClick={() => {
                if (id === "add") {
                  onCreate("news");
                  return;
                }
                setCategoryFilter("");
                setSection(id);
              }}
              className={navClass(id !== "add" && id === section)}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              <span className="whitespace-nowrap">{label}</span>
            </button>
          ))}
        </nav>
        <div className="hidden space-y-2 p-3 md:mt-auto md:block">
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-3 text-xs text-emerald-50 hover:bg-white/10"
          >
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-700">
              <ExternalLink className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">ওয়েবসাইট দেখুন</span>
              <span className="block truncate text-emerald-100/60">deshchitro.com</span>
            </span>
          </a>
          <button
            type="button"
            onClick={onSignOut}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 px-4 py-3 text-sm font-semibold hover:bg-white/15"
          >
            <LogOut className="h-4 w-4" />
            লগআউট
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6 lg:px-8">
          <p className="text-sm font-semibold text-slate-700">অ্যাডমিন কন্ট্রোল প্যানেল</p>
          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-2 rounded-full bg-slate-100 px-3 py-2 text-xs font-medium text-slate-600 sm:inline-flex">
              <CalendarDays className="h-4 w-4" />
              {date}
            </span>
            <button
              type="button"
              onClick={onSignOut}
              aria-label="লগআউট"
              className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600 hover:bg-red-50 hover:text-red-700 md:hidden"
            >
              <LogOut className="h-4 w-4" />
            </button>
            <span className="grid h-9 w-9 place-items-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-800">
              {accountName.slice(0, 1)}
            </span>
          </div>
        </header>

        <main className="mx-auto max-w-[1500px] space-y-5 p-4 sm:p-6 lg:p-8">
          {section === "overview" ? (
            <>
              <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#073d2d] via-[#08623e] to-[#0c8450] p-5 text-white shadow-lg sm:p-7">
                <span
                  aria-hidden="true"
                  className="absolute -right-10 -top-20 h-64 w-64 rounded-full border-[32px] border-white/5"
                />
                <span
                  aria-hidden="true"
                  className="absolute right-32 -bottom-28 h-56 w-56 rounded-full bg-white/5"
                />
                <div className="relative flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-emerald-100">
                      দেশচিত্র মাল্টিমিডিয়া ২৪ · {date}
                    </p>
                    <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
                      স্বাগতম, {accountName}! <span aria-hidden="true">👋</span>
                    </h1>
                    <p className="mt-2 text-sm text-emerald-50/80">
                      আজকের খবর, ভিডিও ও পাঠসংখ্যার বাস্তব সারাংশ।
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onCreate("news")}
                    className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-emerald-900 shadow-sm hover:bg-emerald-50"
                  >
                    <Plus className="h-4 w-4" />
                    নতুন খবর লিখুন
                  </button>
                </div>
              </section>

              {metricsError && (
                <div
                  role="alert"
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                >
                  ড্যাশবোর্ডের পরিসংখ্যান লোড করা যায়নি।
                  <button
                    type="button"
                    onClick={onRetryMetrics}
                    className="font-semibold underline"
                  >
                    আবার চেষ্টা করুন
                  </button>
                </div>
              )}

              <section
                aria-label="সংবাদ পরিসংখ্যান"
                className="grid grid-cols-2 gap-3 xl:grid-cols-4"
              >
                <MetricCard
                  label="মোট খবর"
                  value={metrics?.articleCount}
                  icon={FileText}
                  color="bg-blue-600"
                  hint="সাইটে প্রকাশিত"
                />
                <MetricCard
                  label="ভিডিও খবর"
                  value={metrics?.videoCount}
                  icon={CirclePlay}
                  color="bg-red-600"
                  hint="YouTube ও Facebook"
                />
                <MetricCard
                  label="ব্রেকিং নিউজ"
                  value={metrics?.breakingCount}
                  icon={Zap}
                  color="bg-emerald-600"
                  hint="বর্তমান সংখ্যা"
                />
                <MetricCard
                  label="মোট পাঠ"
                  value={metrics?.viewCount}
                  icon={Eye}
                  color="bg-violet-600"
                  hint="সব খবর মিলিয়ে"
                />
              </section>

              <section className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(320px,0.9fr)]">
                <PublishingChart metrics={metrics} />
                <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                  <div className="mb-4 flex items-center gap-2">
                    <span className="grid h-9 w-9 place-items-center rounded-lg bg-amber-50 text-amber-600">
                      <Sparkles className="h-5 w-5" />
                    </span>
                    <div>
                      <h2 className="font-bold text-slate-900">দ্রুত কাজ</h2>
                      <p className="text-xs text-slate-500">সরাসরি কনটেন্ট ম্যানেজ করুন</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => onCreate("news")}
                      className="flex min-h-20 items-center gap-3 rounded-xl bg-emerald-700 p-3 text-left text-sm font-semibold text-white hover:bg-emerald-800"
                    >
                      <Plus className="h-5 w-5 shrink-0" />
                      <span>নতুন খবর</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onCreate("video")}
                      className="flex min-h-20 items-center gap-3 rounded-xl bg-red-600 p-3 text-left text-sm font-semibold text-white hover:bg-red-700"
                    >
                      <CirclePlay className="h-5 w-5 shrink-0" />
                      <span>ভিডিও যোগ</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSection("articles")}
                      className="flex min-h-20 items-center gap-3 rounded-xl bg-blue-600 p-3 text-left text-sm font-semibold text-white hover:bg-blue-700"
                    >
                      <Newspaper className="h-5 w-5 shrink-0" />
                      <span>খবর ম্যানেজ</span>
                    </button>
                    <a
                      href="/"
                      target="_blank"
                      rel="noreferrer"
                      className="flex min-h-20 items-center gap-3 rounded-xl bg-slate-700 p-3 text-sm font-semibold text-white hover:bg-slate-800"
                    >
                      <ExternalLink className="h-5 w-5 shrink-0" />
                      <span>সাইট দেখুন</span>
                    </a>
                  </div>
                  <div className="mt-4 flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-500">
                    <Tag className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                    Ads, comments ও visitor analytics-এর data সংযুক্ত না থাকায় এই dashboard-এ সেগুলোর
                    অনুমানভিত্তিক সংখ্যা দেখানো হয় না।
                  </div>
                </section>
              </section>

              <section className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(320px,0.9fr)]">
                <section className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
                  <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                    <div className="flex items-center gap-2">
                      <FileText className="h-5 w-5 text-red-600" />
                      <h2 className="font-bold text-slate-900">সর্বশেষ খবর</h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSection("articles")}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-900"
                    >
                      সব দেখুন <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {articlesError ? (
                    <div role="alert" className="p-5 text-sm text-red-700">
                      সর্বশেষ খবর লোড করা যায়নি।{" "}
                      <button
                        type="button"
                        onClick={onRetryArticles}
                        className="font-semibold underline"
                      >
                        আবার চেষ্টা করুন
                      </button>
                    </div>
                  ) : articlesLoading ? (
                    <p role="status" className="p-6 text-sm text-slate-500">
                      খবর লোড হচ্ছে…
                    </p>
                  ) : latest.length ? (
                    <div className="divide-y divide-slate-100">
                      {latest.map((article) => (
                        <div
                          key={article.id}
                          className="grid grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 sm:grid-cols-[72px_minmax(0,1fr)_auto] sm:px-5"
                        >
                          {articleImage(article) ? (
                            <img
                              src={articleImage(article)}
                              alt=""
                              loading="lazy"
                              className="h-12 w-14 rounded-lg object-cover sm:w-[72px]"
                            />
                          ) : (
                            <span className="grid h-12 w-14 place-items-center rounded-lg bg-slate-100 text-slate-400 sm:w-[72px]">
                              <FileText className="h-5 w-5" />
                            </span>
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-900">
                              {article.title}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {categoryName(article.category)} · {timeAgo(article.created_at)}
                            </p>
                          </div>
                          <div className="flex gap-1">
                            <button
                              type="button"
                              aria-label="খবর সম্পাদনা"
                              onClick={() => onEdit(article)}
                              className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-blue-50 hover:text-blue-700"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <Link
                              to="/article/$id"
                              params={{ id: article.id }}
                              aria-label="খবর দেখুন"
                              className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
                            >
                              <ExternalLink className="h-4 w-4" />
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="p-6 text-sm text-slate-500">এখনও কোনো খবর প্রকাশিত হয়নি।</p>
                  )}
                </section>

                <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                  <div className="mb-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                      <h2 className="font-bold text-slate-900">সাম্প্রতিক আপডেট</h2>
                    </div>
                    <span className="text-xs text-slate-400">নিউজ থেকে</span>
                  </div>
                  {articlesError ? (
                    <p role="alert" className="text-sm text-red-700">
                      আপডেট লোড করা যায়নি।
                    </p>
                  ) : latest.length ? (
                    <ol className="space-y-4">
                      {latest.map((article, index) => (
                        <li key={article.id} className="relative flex gap-3">
                          {index < latest.length - 1 && (
                            <span
                              aria-hidden="true"
                              className="absolute left-[5px] top-3 h-full w-px bg-slate-200"
                            />
                          )}
                          <span
                            className={`relative mt-1 h-3 w-3 shrink-0 rounded-full border-2 border-white ${index % 2 ? "bg-blue-500" : "bg-emerald-500"}`}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-slate-800">
                              নতুন খবর যোগ হয়েছে
                            </p>
                            <p className="mt-0.5 truncate text-xs text-slate-500">
                              {article.title}
                            </p>
                            <p className="mt-1 text-[10px] text-slate-400">
                              {timeAgo(article.created_at)}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <p className="text-sm text-slate-500">এখনও কোনো activity নেই।</p>
                  )}
                </section>
              </section>
            </>
          ) : section === "articles" || section === "videos" || section === "youtube" ? (
            <NewsList
              section={section}
              category={categoryFilter}
              onEdit={onEdit}
              onDelete={onDelete}
              onCreate={onCreate}
            />
          ) : section === "categories" ? (
            <CategoryManager
              metrics={metrics}
              metricsError={metricsError}
              onRetryMetrics={onRetryMetrics}
              onManageCategory={(slug) => {
                setCategoryFilter(slug);
                setSection("articles");
              }}
            />
          ) : section === "slider" ? (
            <SliderManager
              articles={articles}
              loading={articlesLoading}
              error={articlesError}
              onRetry={onRetryArticles}
              onToggleTop={onToggleTop}
              saving={topSaving}
            />
          ) : section === "analytics" ? (
            <AnalyticsPanel metrics={metrics} error={metricsError} onRetry={onRetryMetrics} />
          ) : section === "backup" ? (
            <BackupPanel
              onExport={onExport}
              onRestore={onRestore}
              restorePending={restorePending}
            />
          ) : (
            <ModuleSetupNotice section={section} />
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4 text-xs text-slate-400">
            <span>DeshChitro Multimedia 24 · নিরাপদ অ্যাডমিন সেশন</span>
            <Link to="/" className="inline-flex items-center gap-1 hover:text-emerald-700">
              প্রকাশিত সাইটে যান <ExternalLink className="h-3 w-3" />
            </Link>
          </div>
        </main>
      </div>
    </div>
  );
}
