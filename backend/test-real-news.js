import axios from "axios";

const API_URL = "http://78.39.182.49:8000/analyze";

// شبیه‌سازی ID های واقعی از خبرگزاری‌ها
function sanitizeId(originalId, index) {
  if (!originalId) {
    return `news_${Date.now()}_${index}`;
  }

  const timestamp = Date.now();
  const cleanPart = originalId
    .replace(/^https?:\/\//, "")
    .replace(/[^a-zA-Z0-9]/g, "_")
    .substring(0, 30);

  return `news_${timestamp}_${index}_${cleanPart}`;
}

// خبرهای واقعی با ID های مشکل‌دار
const problematicNews = [
  {
    originalId:
      "www.mehrnews.com_news_6758550_%D8%AA%D8%A7%DA%A9%DB%8C%D8%AF-%D8%A7%D8%AA%D8%AD%D8%A7%D8%AF%DB%8C%D9%87",
    title: "تاکید اتحادیه اروپا بر تداوم فشار",
    description: "توضیحات خبر اول",
    content: "محتوای کامل خبر اول",
  },
  {
    originalId:
      "www.irna.ir_news_86086469_%D8%AA%D9%85%D8%B1%DB%8C%D9%86-%D8%A7%D8%B3%D8%AA%D9%82%D9%84%D8%A7%D9%84",
    title: "تمرین استقلال زیر نظر سهراب",
    description: "توضیحات خبر دوم",
    content: "محتوای کامل خبر دوم",
  },
  {
    originalId: "www.tasnimnews.com/fa/news/1404/12/05/3189456",
    title: "خبر تسنیم",
    description: "توضیحات خبر سوم",
    content: "محتوای کامل خبر سوم",
  },
];

async function testRealNews() {
  console.log("🧪 Testing Real News with Problematic IDs\n");
  console.log("=".repeat(80));

  // تبدیل به فرمت API با ID های sanitize شده
  const newsForAPI = problematicNews.map((item, index) => {
    const sanitizedId = sanitizeId(item.originalId, index);

    console.log(`\n📰 News ${index + 1}:`);
    console.log(`Original ID: ${item.originalId.substring(0, 60)}...`);
    console.log(`Sanitized ID: ${sanitizedId}`);
    console.log(`Title: ${item.title}`);

    return {
      id: sanitizedId,
      title: item.title,
      description: item.description,
      content: item.content,
      source: "rss",
      channel: "تست",
      publishedAt: new Date().toISOString(),
    };
  });

  console.log(`\n${"=".repeat(80)}`);
  console.log("📤 Sending to Analysis API...\n");

  try {
    const startTime = Date.now();

    const response = await axios.post(
      API_URL,
      { news: newsForAPI },
      {
        headers: {
          "Content-Type": "application/json",
        },
        timeout: 60000,
      },
    );

    const duration = Date.now() - startTime;

    console.log("✅ SUCCESS!");
    console.log(`⏱️  Duration: ${duration}ms`);
    console.log(`📊 Status: ${response.status}`);
    console.log(`📝 Analyzed: ${response.data.analyzed_news.length} items\n`);

    // نمایش نتایج
    response.data.analyzed_news.forEach((item, index) => {
      console.log(`${index + 1}. ${item.id}`);
      console.log(`   Sentiment: ${item.sentiment}`);
      console.log(`   Topic: ${item.topic}`);
      console.log(`   Alert Score: ${item.AlertScore}`);
      console.log();
    });

    console.log("=".repeat(80));
    console.log("✨ All news items analyzed successfully!");
    console.log("=".repeat(80));
  } catch (error) {
    console.log("❌ FAILED!");
    console.log(`Error: ${error.message}`);

    if (error.response) {
      console.log(`Status: ${error.response.status}`);
      console.log(`Response:`, error.response.data);
    }

    console.log("\n💡 This means the API still has issues with these IDs");
  }
}

testRealNews();
