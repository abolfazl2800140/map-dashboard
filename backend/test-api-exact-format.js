import axios from "axios";

console.log("🔍 Testing with EXACT backend format\n");

async function testAPI() {
  const apiUrl = "http://78.39.182.49:8000/analyze";

  // فرمت دقیق backend
  const testNews = {
    news: [
      {
        id: "https://www.yjc.ir/fa/news/9058773/test",
        title: "کشف اقیانوس پنهان زیر یخ",
        description:
          "کشف یک اقیانوس پنهان زیر یخ، راز ۲۳ میلیون ساله در قطب جنوب را فاش کرد.",
        content:
          "کشف یک اقیانوس پنهان زیر یخ، راز ۲۳ میلیون ساله در قطب جنوب را فاش کرد.",
        source: "rss",
        channel: "باشگاه خبرنگاران جوان",
        imageUrl: "https://cdn.yjc.ir/files/fa/news/1404/12/5/21206424_504.png",
        sourceUrl: "https://www.yjc.ir/fa/news/9058773/test",
        publishedAt: "2026-02-24T09:11:18.000Z",
      },
    ],
  };

  console.log("📤 Sending with exact backend format...");
  console.log("Fields:", Object.keys(testNews.news[0]).join(", "));
  console.log("");

  try {
    const response = await axios.post(apiUrl, testNews, {
      headers: {
        "Content-Type": "application/json",
      },
      timeout: 30000,
      validateStatus: () => true,
    });

    console.log("📥 Response:");
    console.log("Status:", response.status);
    console.log("");

    if (response.status === 200) {
      console.log("✅ SUCCESS with exact format!");
      console.log(JSON.stringify(response.data, null, 2));
    } else if (response.status === 500) {
      console.log("❌ ERROR 500 with exact format!");
      console.log("Response:", JSON.stringify(response.data, null, 2));
      console.log("\n💡 این یعنی API با این فرمت مشکل داره");
    } else {
      console.log("⚠️  Status:", response.status);
      console.log("Response:", JSON.stringify(response.data, null, 2));
    }
  } catch (error) {
    console.log("❌ Request failed:", error.message);
    if (error.response) {
      console.log("Status:", error.response.status);
      console.log("Data:", error.response.data);
    }
  }

  console.log("\n" + "=".repeat(60));

  // حالا بدون imageUrl و sourceUrl تست کنیم
  console.log("\n🔍 Testing WITHOUT imageUrl and sourceUrl...\n");

  const testNews2 = {
    news: [
      {
        id: "test-456",
        title: "کشف اقیانوس پنهان زیر یخ",
        description:
          "کشف یک اقیانوس پنهان زیر یخ، راز ۲۳ میلیون ساله در قطب جنوب را فاش کرد.",
        content:
          "کشف یک اقیانوس پنهان زیر یخ، راز ۲۳ میلیون ساله در قطب جنوب را فاش کرد.",
        source: "rss",
        channel: "باشگاه خبرنگاران جوان",
        publishedAt: "2026-02-24T09:11:18.000Z",
      },
    ],
  };

  try {
    const response = await axios.post(apiUrl, testNews2, {
      headers: {
        "Content-Type": "application/json",
      },
      timeout: 30000,
      validateStatus: () => true,
    });

    console.log("📥 Response:");
    console.log("Status:", response.status);
    console.log("");

    if (response.status === 200) {
      console.log("✅ SUCCESS without imageUrl/sourceUrl!");
      console.log(JSON.stringify(response.data, null, 2));
    } else {
      console.log("❌ ERROR:", response.status);
      console.log("Response:", JSON.stringify(response.data, null, 2));
    }
  } catch (error) {
    console.log("❌ Request failed:", error.message);
  }
}

testAPI();
