import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session } from "@supabase/supabase-js";
import { toast } from "sonner";
import { Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { allArticlesQuery, articleImage, ARTICLE_LIST_COLUMNS, EDITABLE_CATEGORIES, toBn, youtubeId, facebookEmbed, type Article } from "@/lib/news";
import { adminDashboardMetricsQuery, parseArticleBackup } from "@/lib/admin-dashboard";
import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { RichEditor } from "@/components/site/RichEditor";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "সম্পাদক প্যানেল | দেশচিত্র" },
      { name: "description", content: "দেশচিত্র সংবাদ ব্যবস্থাপনা।" },
      { property: "og:title", content: "সম্পাদক প্যানেল | দেশচিত্র" },
      { property: "og:description", content: "দেশচিত্র সংবাদ ব্যবস্থাপনা।" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

function useSession() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    void supabase.auth.getSession().then(({ data: d }) => setSession(d.session));
    return () => data.subscription.unsubscribe();
  }, []);
  return session;
}

function AuthForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setBusy(false);
    if (signInError) {
      const message = signInError.message === "Invalid login credentials"
        ? "ইমেইল বা পাসওয়ার্ড সঠিক হয়নি। হুবহু লিখে আবার চেষ্টা করুন।"
        : signInError.message === "Email not confirmed"
          ? "আপনার ইমেইলটি এখনও নিশ্চিত হয়নি।"
          : "লগইন করা যায়নি। কিছুক্ষণ পরে আবার চেষ্টা করুন।";
      setError(message);
      return;
    }
    toast.success("অ্যাডমিন প্যানেল খুলছে…");
  };

  return (
    <main className="flex min-h-[65vh] items-center justify-center bg-muted px-4 py-12">
      <form onSubmit={submit} className="w-full max-w-md rounded-md border border-border bg-card p-7 shadow-lg sm:p-9">
        <div className="mb-7 border-l-4 border-primary pl-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">দেশচিত্র</p>
          <h1 className="mt-1 text-3xl font-bold text-headline">অ্যাডমিন প্যানেল</h1>
          <p className="mt-2 text-sm text-muted-foreground">অ্যাডমিন ইমেইল ও পাসওয়ার্ড দিয়ে সরাসরি প্রবেশ করুন।</p>
        </div>
        <div className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="email">অ্যাডমিন ইমেইল</Label>
            <Input id="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className="h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">পাসওয়ার্ড</Label>
            <Input id="password" type="password" autoComplete="current-password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className="h-11" />
          </div>
          {error && <p role="alert" className="rounded-sm bg-destructive/10 p-3 text-sm font-medium text-destructive">{error}</p>}
          <Button type="submit" className="h-11 w-full text-base" disabled={busy}>
            {busy ? "যাচাই করা হচ্ছে…" : "প্যানেলে ঢুকুন"}
          </Button>
        </div>
      </form>
    </main>
  );
}

type Draft = Pick<Article, "title" | "summary" | "category" | "image_url" | "image_caption" | "reporter" | "is_breaking" | "show_on_top" | "body" | "youtube_url" | "facebook_url">;
const EMPTY: Draft = { title: "", summary: "", category: "bangladesh", image_url: "", image_caption: "", reporter: "নিজস্ব প্রতিবেদক", is_breaking: false, show_on_top: true, body: "", youtube_url: "", facebook_url: "" };

function Editor({ initial, id, kind, onDone }: { initial: Draft; id: string | null; kind: "news" | "video"; onDone: () => void }) {
  const [d, setD] = useState<Draft>(initial);
  const qc = useQueryClient();
  const hasVideo = Boolean(youtubeId(d.youtube_url) || facebookEmbed(d.facebook_url));
  const save = useMutation({
    mutationFn: async () => {
      const res = id
        ? await supabase.from("articles").update({ ...d, updated_at: new Date().toISOString() }).eq("id", id)
        : await supabase.from("articles").insert(d);
      if (res.error) throw new Error(res.error.message);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["articles"] });
      void qc.invalidateQueries({ queryKey: ["admin", "articles"] });
      void qc.invalidateQueries({ queryKey: ["admin", "dashboard-metrics"] });
      toast.success("সংরক্ষিত হয়েছে");
      onDone();
    },
    onError: (e) => toast.error(e.message),
  });
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));
  const [uploading, setUploading] = useState(false);
  const upload = async (file: File) => {
    setUploading(true);
    const path = `${Date.now()}-${file.name.replace(/[^A-Za-z0-9._-]/g, "_")}`;
    const up = await supabase.storage.from("news-images").upload(path, file, { contentType: file.type });
    if (up.error) { setUploading(false); toast.error(up.error.message); return; }
    const signed = await supabase.storage.from("news-images").createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
    setUploading(false);
    if (signed.error) { toast.error(signed.error.message); return; }
    set("image_url", signed.data.signedUrl);
    toast.success("ছবি আপলোড হয়েছে");
  };
  const vid = youtubeId(d.youtube_url);
  return (
    <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="space-y-4 rounded-sm border border-border p-5">
      <h2 className="text-xl font-bold text-headline">{id ? "খবর সম্পাদনা" : kind === "video" ? "নতুন ভিডিও খবর" : "নতুন খবর"}</h2>
      <div className="space-y-1"><Label htmlFor="t">শিরোনাম (Headline)</Label><Input id="t" required value={d.title} onChange={(e) => set("title", e.target.value)} /></div>
      <div className="space-y-1"><Label htmlFor="s">সারসংক্ষেপ</Label><Textarea id="s" value={d.summary} onChange={(e) => set("summary", e.target.value)} /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1"><Label htmlFor="c">বিভাগ (Category)</Label>
          <select id="c" value={d.category} onChange={(e) => set("category", e.target.value)} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
            {EDITABLE_CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.bn}</option>)}
          </select>
        </div>
        <div className="space-y-1"><Label htmlFor="r">প্রতিবেদক</Label><Input id="r" value={d.reporter} onChange={(e) => set("reporter", e.target.value)} /></div>
      </div>
      <div className="space-y-1">
        <Label htmlFor="img">ছবি (Featured Image) — লিংক দিন অথবা কম্পিউটার থেকে আপলোড করুন</Label>
        <div className="flex gap-2">
          <Input id="img" value={d.image_url} onChange={(e) => set("image_url", e.target.value)} placeholder="https://…" />
          <label className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-md border border-input px-3 text-sm hover:bg-secondary">
            <Upload className="h-4 w-4" />{uploading ? "আপলোড হচ্ছে…" : "আপলোড"}
            <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); }} />
          </label>
        </div>
      </div>
      {articleImage(d) && <img src={articleImage(d)} alt="" className="h-32 rounded-sm object-cover" />}
      <div className="space-y-1">
        <Label htmlFor="yt">YouTube ভিডিও লিংক (ঐচ্ছিক)</Label>
        <Input id="yt" value={d.youtube_url} onChange={(e) => set("youtube_url", e.target.value)} placeholder="https://www.youtube.com/watch?v=…" />
        {d.youtube_url && !vid && <p className="text-xs text-destructive">সঠিক YouTube লিংক দিন।</p>}
        {vid && <p className="text-xs text-muted-foreground">ভিডিওটি খবরের পাতায় ও হোমপেজের ভিডিও সেকশনে দেখাবে। ছবি না দিলে ভিডিওর থাম্বনেইল ব্যবহার হবে।</p>}
      </div>
      <div className="space-y-1">
        <Label htmlFor="fb">Facebook ভিডিও লিংক (ঐচ্ছিক)</Label>
        <Input id="fb" value={d.facebook_url} onChange={(e) => set("facebook_url", e.target.value)} placeholder="https://www.facebook.com/…/videos/…" />
        {d.facebook_url && !facebookEmbed(d.facebook_url) && <p className="text-xs text-destructive">সঠিক Facebook ভিডিও লিংক দিন।</p>}
        {facebookEmbed(d.facebook_url) && <p className="text-xs text-muted-foreground">ভিডিওটি খবরের পাতায় দেখাবে। ভিডিওটি Facebook-এ পাবলিক হতে হবে। একটা ছবিও দিন, সেটা কার্ডে দেখাবে।</p>}
        {kind === "video" && !hasVideo && <p className="text-xs text-destructive">ভিডিও খবর সংরক্ষণ করতে একটি বৈধ YouTube বা Facebook ভিডিও লিংক দিন।</p>}
      </div>
      <div className="space-y-1"><Label htmlFor="cap">ছবির ক্যাপশন</Label><Input id="cap" value={d.image_caption} onChange={(e) => set("image_caption", e.target.value)} /></div>
      <div className="flex flex-wrap gap-6">
        <label className="flex items-center gap-2"><Switch checked={d.is_breaking} onCheckedChange={(v) => set("is_breaking", v)} />ব্রেকিং নিউজ</label>
        <label className="flex items-center gap-2"><Switch checked={d.show_on_top} onCheckedChange={(v) => set("show_on_top", v)} />হোমপেজের শীর্ষে দেখাও</label>
      </div>
      <div className="space-y-1"><Label>মূল লেখা</Label><RichEditor value={d.body} onChange={(v) => set("body", v)} /></div>
      <div className="flex gap-2"><Button type="submit" disabled={save.isPending || uploading || (d.youtube_url !== "" && !vid) || (d.facebook_url !== "" && !facebookEmbed(d.facebook_url)) || (kind === "video" && !hasVideo)}>সংরক্ষণ করুন</Button><Button type="button" variant="outline" onClick={onDone}>বাতিল</Button></div>
    </form>
  );
}

function Dashboard({ session }: { session: Session }) {
  const role = useQuery({
    queryKey: ["is-admin", session.user.id],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("has_role", { _user_id: session.user.id, _role: "admin" });
      if (error) throw new Error(error.message);
      return data === true;
    },
  });
  const list = useQuery({ ...allArticlesQuery(), enabled: role.data === true });
  const metrics = useQuery({ ...adminDashboardMetricsQuery(), enabled: role.data === true, refetchInterval: 60_000 });
  const qc = useQueryClient();
  const [editing, setEditing] = useState<{ id: string | null; draft: Draft; kind: "news" | "video" } | null>(null);
  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("articles").delete().eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["articles"] });
      void qc.invalidateQueries({ queryKey: ["admin", "articles"] });
      void qc.invalidateQueries({ queryKey: ["admin", "dashboard-metrics"] });
      toast.success("মুছে ফেলা হয়েছে");
    },
    onError: (e) => toast.error(e.message),
  });
  const toggleTop = useMutation({
    mutationFn: async (article: Article) => {
      const { error } = await supabase
        .from("articles")
        .update({ show_on_top: !article.show_on_top })
        .eq("id", article.id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["articles"] });
      void qc.invalidateQueries({ queryKey: ["admin", "articles"] });
      toast.success("হোমপেজের লিড সেটিং আপডেট হয়েছে");
    },
    onError: (e) => toast.error(e.message),
  });
  const restore = useMutation({
    mutationFn: async (articles: Article[]) => {
      const batchSize = 100;
      for (let start = 0; start < articles.length; start += batchSize) {
        const { error } = await supabase
          .from("articles")
          .upsert(articles.slice(start, start + batchSize), { onConflict: "id" });
        if (error) throw new Error(error.message);
      }
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["articles"] });
      void qc.invalidateQueries({ queryKey: ["admin", "articles"] });
      void qc.invalidateQueries({ queryKey: ["admin", "dashboard-metrics"] });
      toast.success("Article backup restore সম্পন্ন হয়েছে");
    },
    onError: (e) => toast.error(e.message),
  });
  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("লগআউট হয়েছে");
  };
  if (role.isLoading) return <p className="p-10 text-center">লোড হচ্ছে…</p>;
  if (role.isError) return <div role="alert" className="mx-auto my-16 max-w-md space-y-4 text-center"><p>অ্যাডমিন অনুমতি যাচাই করা যায়নি।</p><Button variant="outline" onClick={() => void role.refetch()}>আবার চেষ্টা করুন</Button></div>;
  if (!role.data) return <div className="mx-auto my-16 max-w-md space-y-4 text-center"><p>এই অ্যাকাউন্টের সম্পাদনার অনুমতি নেই।</p><Button variant="outline" onClick={() => void signOut()}>লগআউট</Button></div>;
  const create = (kind: "news" | "video") => setEditing({ id: null, draft: EMPTY, kind });
  const edit = (article: Article) => setEditing({
    id: article.id,
    kind: article.youtube_url || article.facebook_url ? "video" : "news",
    draft: {
      title: article.title,
      summary: article.summary,
      category: article.category,
      image_url: article.image_url,
      image_caption: article.image_caption,
      reporter: article.reporter,
      is_breaking: article.is_breaking,
      show_on_top: article.show_on_top,
      body: article.body,
      youtube_url: article.youtube_url,
      facebook_url: article.facebook_url,
    },
  });
  const exportArticles = async () => {
    const articles: Article[] = [];
    const pageSize = 500;
    let start = 0;
    while (true) {
      const { data, error } = await supabase
        .from("articles")
        .select(ARTICLE_LIST_COLUMNS)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(start, start + pageSize - 1);
      if (error) {
        toast.error(error.message);
        return;
      }
      articles.push(...data);
      if (data.length < pageSize) break;
      start += pageSize;
    }

    const blob = new Blob([JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), articles }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `deshchitro-articles-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
    toast.success(`${toBn(articles.length)}টি খবর export করা হয়েছে`);
  };
  const restoreArticles = async (file: File) => {
    if (file.size > 50 * 1024 * 1024) {
      toast.error("Backup file ৫০ MB-এর বেশি হতে পারবে না।");
      return;
    }

    let data: unknown;
    try {
      data = JSON.parse(await file.text());
    } catch {
      toast.error("ফাইলটি পড়া যাচ্ছে না বা JSON সঠিক নয়।");
      return;
    }

    let articles: Article[];
    try {
      articles = parseArticleBackup(data);
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      toast.error(error.message);
      return;
    }
    if (!articles.length) {
      toast.error("Backup-এ কোনো খবর নেই।");
      return;
    }
    if (!window.confirm(`${toBn(articles.length)}টি খবর restore হবে। একই ID থাকলে বর্তমান খবর replace হবে। চালিয়ে যাবেন?`)) return;
    restore.mutate(articles);
  };

  if (editing) {
    return <Editor key={editing.id ?? editing.kind} id={editing.id} kind={editing.kind} initial={editing.draft} onDone={() => setEditing(null)} />;
  }

  return (
    <AdminDashboard
      session={session}
      articles={list.data ?? []}
      metrics={metrics.data}
      articlesLoading={list.isPending}
      articlesError={list.isError}
      metricsError={metrics.isError}
      onRetryArticles={() => void list.refetch()}
      onRetryMetrics={() => void metrics.refetch()}
      onCreate={create}
      onEdit={edit}
      onDelete={(id) => del.mutate(id)}
      onToggleTop={(article) => toggleTop.mutate(article)}
      topSaving={toggleTop.isPending}
      onExport={() => void exportArticles()}
      onRestore={(file) => void restoreArticles(file)}
      restorePending={restore.isPending}
      onSignOut={() => void signOut()}
    />
  );
}

function AdminPage() {
  const session = useSession();
  if (session === undefined) return <p className="p-10 text-center">লোড হচ্ছে…</p>;
  if (!session) return <AuthForm />;
  return <Dashboard session={session} />;
}
