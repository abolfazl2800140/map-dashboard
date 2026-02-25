/**
 * اسکریپت تست سیستم تحلیل اخبار
 *
 * این اسکریپت یک خبر نمونه می‌سازه و تحلیلش می‌کنه
 */

import axios from "axios";

const ANALYSIS_API_URL = "http://78.39.182.49:8000/analyze";

// خبر نمونه برای تست
const sampleNews = {
  news: [
    {
      id: "test-123",
      title: "حادثه تصادف در تهران",
      description: "یک حادثه تصادف شدید در بزرگراه آزادی تهران رخ داد",
      content:
        "یک حادثه تصادف شدید در بزرگراه آزادی تهران رخ داد که منجر به مصدومیت چند نفر شد. نیروهای امدادی به سرعت به محل حادثه اعزام شدند.",
      source: "telegram",
      channel: "@test_channel",
      imageUrl: "",
      sourceUrl: "https://t.me/test_channel/123",
      publishedAt: new Date().toISOString(),
    },
  ],
};

async function testAnalysis() {
  console.log("🧪 شروع تست سیستم تحلیل اخبار...\n");
  console.log("📤 ارسال خبر به API تحلیل...");
  console.log("URL:", ANALYSIS_API_URL);
  console.log("خبر:", JSON.stringify(sampleNews, null, 2));
  console.log("\n⏳ در حال انتظار برای پاسخ...\n");

  try {
    const response = await axios.post(ANALYSIS_API_URL, sampleNews, {
      headers: {
        "Content-Type": "application/json",
      },
      timeout: 60000,
    });

    console.log("✅ تحلیل موفقیت‌آمیز بود!\n");
    console.log("📥 نتایج تحلیل:");
    console.log(JSON.stringify(response.data, null, 2));

    // نمایش نتایج به صورت خوانا
    if (response.data.analyzed_news && response.data.analyzed_news.length > 0) {
      const result = response.data.analyzed_news[0];
      console.log("\n📊 خلاصه نتایج:");
      console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
      console.log(`😊 احساس: ${result.sentiment}`);
      console.log(`📂 موضوع: ${result.topic}`);
      console.log(`🔑 کلمات کلیدی: ${result.keywords.join(", ")}`);
      console.log(`⚠️  امتیاز هشدار: ${result.AlertScore}`);
      if (result.location) {
        console.log(
          `📍 موقعیت: ${result.location.name} (${result.location.lat}, ${result.location.lng})`,
        );
      }
      console.log(`📝 خلاصه: ${result.summary}`);
      console.log(`💭 دلیل: ${result.reasoning}`);
      console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    }

    console.log("\n✨ تست با موفقیت انجام شد!");
  } catch (error) {
    console.error("\n❌ خطا در تحلیل:");
    if (error.response) {
      console.error("Status:", error.response.status);
      console.error("Data:", error.response.data);
    } else if (error.request) {
      console.error("هیچ پاسخی از سرور دریافت نشد");
      console.error("آیا API در دسترس است؟");
    } else {
      console.error("Error:", error.message);
    }
    process.exit(1);
  }
}

testAnalysis();
