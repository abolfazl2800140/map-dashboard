import axios from "axios";

console.log("🔍 Detailed API Test\n");

async function testAPI() {
  const apiUrl = "http://78.39.182.49:8000/analyze";

  // یک خبر ساده برای تست
  const testNews = {
    news: [
      {
        id: "test-123",
        title: "تست خبر",
        description: "این یک خبر تستی است",
        content: "محتوای کامل خبر تستی",
        source: "rss",
        channel: "تست",
        publishedAt: new Date().toISOString(),
      },
    ],
  };

  console.log("📤 Sending request to API...");
  console.log("URL:", apiUrl);
  console.log("Data:", JSON.stringify(testNews, null, 2));
  console.log("");

  try {
    const response = await axios.post(apiUrl, testNews, {
      headers: {
        "Content-Type": "application/json",
      },
      timeout: 30000,
      validateStatus: () => true, // قبول همه status code ها
    });

    console.log("📥 Response received:");
    console.log("Status:", response.status);
    console.log("Status Text:", response.statusText);
    console.log("");

    if (response.status === 200) {
      console.log("✅ SUCCESS!");
      console.log("Response data:", JSON.stringify(response.data, null, 2));
    } else {
      console.log("❌ ERROR!");
      console.log("Response data:", JSON.stringify(response.data, null, 2));

      if (response.status === 500) {
        console.log("\n💡 خطای 500 یعنی:");
        console.log("   - API درخواست را دریافت کرد");
        console.log("   - اما نتوانست آن را پردازش کند");
        console.log("   - مشکل از سمت سرور API است");
        console.log("   - باید لاگ‌های API را بررسی کنید");
      }
    }
  } catch (error) {
    console.log("❌ Request failed:");
    console.log("Error:", error.message);

    if (error.response) {
      console.log("Status:", error.response.status);
      console.log("Data:", error.response.data);
    } else if (error.code === "ECONNREFUSED") {
      console.log("💡 API server در دسترس نیست");
    } else if (error.code === "ETIMEDOUT") {
      console.log("💡 Timeout - API خیلی طول کشید");
    }
  }
}

testAPI();
