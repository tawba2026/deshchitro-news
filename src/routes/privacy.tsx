import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "গোপনীয়তা নীতি | দেশচিত্র" },
      { name: "description", content: "দেশচিত্রের গোপনীয়তা নীতি।" },
      { property: "og:title", content: "গোপনীয়তা নীতি | দেশচিত্র" },
      { property: "og:description", content: "দেশচিত্রের গোপনীয়তা নীতি।" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <div className="article-body mx-auto max-w-3xl px-4 py-10">
      <h1 className="mb-6 text-3xl font-bold text-headline">গোপনীয়তা নীতি</h1>
      <p>দেশচিত্র পাঠকের ব্যক্তিগত তথ্যের গোপনীয়তাকে সর্বোচ্চ গুরুত্ব দেয়। আমরা কোনো ব্যক্তিগত তথ্য তৃতীয় পক্ষের কাছে বিক্রি করি না।</p>
      <h2>যে তথ্য সংগ্রহ করা হয়</h2>
      <p>সাইট ব্যবহারের সাধারণ পরিসংখ্যান, যেমন কোন খবর বেশি পড়া হয়, সেবার মান উন্নয়নে ব্যবহৃত হয়।</p>
      <h2>যোগাযোগ</h2>
      <p>যেকোনো প্রশ্নে লিখুন: news@deshchitro.com</p>
    </div>
  ),
});
