import fs from "fs";
import path from "path";

// خواندن آخرین لاگ از فایل یا از حافظه
// برای الان، یه نمونه ساده می‌سازیم

const samplePayload = {
  news: [
    {
      id: "news_1771937768343_0",
      title: "آزمایش سازه ماکارونی توسط یک فرد سنگین وزن + فیلم",
      description: "مجری سنگین وزن تلویزیون اقدام به آزمایش یک سازه سبک کرد.",
      content:
        "آزمایش سازه ماکارونی توسط یک فرد سنگین وزن + فیلم\n\nمجری سنگین وزن تلویزیون اقدام به آزمایش یک سازه سبک کرد.",
      source: "rss",
      channel: "باشگاه",
      imageUrl: "https://example.com/image.jpg",
      sourceUrl: "https://www.yjc.ir/fa/news/9058886",
      publishedAt: "2026-02-24T12:56:08.000Z",
    },
  ],
};

console.log("📦 Sample API Payload Structure:\n");
console.log(JSON.stringify(samplePayload, null, 2));

console.log(
  "\n\n📝 To see the actual payload being sent, check the server logs.",
);
console.log("Look for: 'Sending news to analysis API'");
