import { Link } from "@tanstack/react-router";
import { Logo } from "./Logo";
import { CATEGORIES, toBn } from "@/lib/news";

export function Footer() {
  return (
    <footer className="mt-16 bg-ink text-ink-foreground">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 md:grid-cols-3">
        <div>
          <Logo light />
          <p className="mt-4 text-sm opacity-80">সত্য, নিরপেক্ষ ও দায়িত্বশীল সাংবাদিকতায় বিশ্বাসী একটি বাংলা সংবাদমাধ্যম।</p>
        </div>
        <div className="text-sm leading-7 opacity-90">
          <p><span className="font-semibold">সম্পাদক ও প্রকাশক:</span> মোহাম্মদ আরিফুল ইসলাম</p>
          <p><span className="font-semibold">কার্যালয়:</span> বাড়ি ২৭, সড়ক ১১, বনানী, ঢাকা-১২১৩</p>
          <p><span className="font-semibold">ইমেইল:</span> <a className="font-en hover:underline" href="mailto:news@deshchitro.com">news@deshchitro.com</a></p>
          <p><span className="font-semibold">ফোন:</span> <span className="font-en">+880 2 5501 2345</span></p>
        </div>
        <div>
          <p className="mb-3 font-semibold">বিভাগসমূহ</p>
          <div className="grid grid-cols-2 gap-2 text-sm opacity-90">
            {CATEGORIES.map((c) => (
              <Link key={c.slug} to="/category/$slug" params={{ slug: c.slug }} className="hover:text-primary">{c.bn}</Link>
            ))}
          </div>
        </div>
      </div>
      <div className="border-t border-ink-muted">
        <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-2 px-4 py-4 text-xs opacity-70">
          <span>© {toBn(2026)} দেশচিত্র — সর্বস্বত্ব সংরক্ষিত</span>
          <span className="flex gap-4"><Link to="/privacy" className="hover:underline">গোপনীয়তা নীতি</Link><Link to="/admin" className="hover:underline">সম্পাদক প্যানেল</Link></span>
        </div>
      </div>
    </footer>
  );
}
