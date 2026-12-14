import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session } from "@supabase/supabase-js";
import { toast } from "sonner";
import { Pencil, Trash2, Plus, LogOut, Upload, ExternalLink } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { allArticlesQuery, articleImage, categoryName, EDITABLE_CATEGORIES, timeAgo, toBn, youtubeId, facebookEmbed, type Article } from "@/lib/news";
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

function Editor({ initial, id, onDone }: { initial: Draft; id: string | null; onDone: () => void }) {
  const [d, setD] = useState<Draft>(initial);
  const qc = useQueryClient();
  const save = useMutation({
    mutationFn: async () => {
      const res = id
        ? await supabase.from("articles").update({ ...d, updated_at: new Date().toISOString() }).eq("id", id)
        : await supabase.from("articles").insert(d);
      if (res.error) throw new Error(res.error.message);
    },
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["articles"] }); toast.success("সংরক্ষিত হয়েছে"); onDone(); },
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
      <h2 className="text-xl font-bold text-headline">{id ? "খবর সম্পাদনা" : "নতুন খবর"}</h2>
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
      </div>
      <div className="space-y-1"><Label htmlFor="cap">ছবির ক্যাপশন</Label><Input id="cap" value={d.image_caption} onChange={(e) => set("image_caption", e.target.value)} /></div>
      <div className="flex flex-wrap gap-6">
        <label className="flex items-center gap-2"><Switch checked={d.is_breaking} onCheckedChange={(v) => set("is_breaking", v)} />ব্রেকিং নিউজ</label>
        <label className="flex items-center gap-2"><Switch checked={d.show_on_top} onCheckedChange={(v) => set("show_on_top", v)} />হোমপেজের শীর্ষে দেখাও</label>
      </div>
      <div className="space-y-1"><Label>মূল লেখা</Label><RichEditor value={d.body} onChange={(v) => set("body", v)} /></div>
      <div className="flex gap-2"><Button type="submit" disabled={save.isPending || uploading || (d.youtube_url !== "" && !vid) || (d.facebook_url !== "" && !facebookEmbed(d.facebook_url))}>সংরক্ষণ করুন</Button><Button type="button" variant="outline" onClick={onDone}>বাতিল</Button></div>
    </form>
  );
}

function Dashboard({ session }: { session: Session }) {
  const role = useQuery({
    queryKey: ["is-admin", session.user.id],
    queryFn: async () => {
      const { data } = await supabase.rpc("has_role", { _user_id: session.user.id, _role: "admin" });
      return data === true;
    },
  });
  const list = useQuery(allArticlesQuery());
  const qc = useQueryClient();
  const [editing, setEditing] = useState<{ id: string | null; draft: Draft } | null>(null);
  const [filter, setFilter] = useState("");
  const all = list.data ?? [];
  const shown = all.filter((a) => a.title.includes(filter.trim()));
  const del = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("articles").delete().eq("id", id); if (error) throw new Error(error.message); },
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["articles"] }); toast.success("মুছে ফেলা হয়েছে"); },
    onError: (e) => toast.error(e.message),
  });
  const signOut = <Button variant="outline" onClick={() => void supabase.auth.signOut()}><LogOut className="h-4 w-4" />লগআউট</Button>;
  if (role.isLoading) return <p className="p-10 text-center">লোড হচ্ছে…</p>;
  if (!role.data) return <div className="mx-auto my-16 max-w-md space-y-4 text-center"><p>এই অ্যাকাউন্টের সম্পাদনার অনুমতি নেই।</p>{signOut}</div>;
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold text-headline">সম্পাদক প্যানেল</h1>
        <div className="flex gap-2">
          <Button onClick={() => setEditing({ id: null, draft: EMPTY })}><Plus className="h-4 w-4" />নতুন খবর</Button>
          {signOut}
        </div>
      </div>
      {editing ? (
        <Editor key={editing.id ?? "new"} id={editing.id} initial={editing.draft} onDone={() => setEditing(null)} />
      ) : (
        <>
        <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["মোট খবর", all.length],
            ["ব্রেকিং", all.filter((a) => a.is_breaking).length],
            ["ভিডিও খবর", all.filter((a) => a.youtube_url || a.facebook_url).length],
            ["মোট পাঠ", all.reduce((n, a) => n + a.views, 0)],
          ].map(([l, n]) => (
            <div key={String(l)} className="rounded-sm border border-border p-4"><p className="text-sm text-muted-foreground">{l}</p><p className="text-2xl font-bold text-headline">{toBn(Number(n))}</p></div>
          ))}
        </div>
        <Input className="mb-3" placeholder="শিরোনাম দিয়ে খুঁজুন…" value={filter} onChange={(e) => setFilter(e.target.value)} />
        <div className="divide-y divide-border rounded-sm border border-border">
          {shown.map((a) => (
            <div key={a.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 p-3">
              <img src={articleImage(a)} alt="" className="h-12 w-16 shrink-0 rounded-sm object-cover" />
              <div className="min-w-0">
                <p className="truncate font-semibold text-headline">{a.title}</p>
                <p className="text-xs text-muted-foreground">
                  {categoryName(a.category)} · {timeAgo(a.created_at)}
                  {a.is_breaking && <span className="ml-2 font-semibold text-primary">ব্রেকিং</span>}
                  {!a.show_on_top && <span className="ml-2 text-muted-foreground">শীর্ষে লুকানো</span>}
                  {(a.youtube_url || a.facebook_url) && <span className="ml-2 font-semibold text-primary">ভিডিও</span>}
                </p>
              </div>
              <div className="flex shrink-0 gap-1">
                <Button size="icon" variant="ghost" aria-label="দেখুন" asChild><Link to="/article/$id" params={{ id: a.id }}><ExternalLink className="h-4 w-4" /></Link></Button>
                <Button size="icon" variant="ghost" aria-label="সম্পাদনা" onClick={() => setEditing({ id: a.id, draft: { title: a.title, summary: a.summary, category: a.category, image_url: a.image_url, image_caption: a.image_caption, reporter: a.reporter, is_breaking: a.is_breaking, show_on_top: a.show_on_top, body: a.body, youtube_url: a.youtube_url, facebook_url: a.facebook_url } })}><Pencil className="h-4 w-4" /></Button>
                <Button size="icon" variant="ghost" aria-label="মুছুন" onClick={() => { if (confirm("খবরটি মুছে ফেলবেন?")) del.mutate(a.id); }}><Trash2 className="h-4 w-4 text-destructive" /></Button>
              </div>
            </div>
          ))}
        </div>
        </>
      )}
    </div>
  );
}

function AdminPage() {
  const session = useSession();
  if (session === undefined) return <p className="p-10 text-center">লোড হচ্ছে…</p>;
  if (!session) return <AuthForm />;
  return <Dashboard session={session} />;
}
