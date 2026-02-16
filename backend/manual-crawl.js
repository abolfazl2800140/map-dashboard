import fetch from "node-fetch";

async function manualCrawl() {
  try {
    console.log("🔄 Starting manual crawl...");

    // Login first
    const loginResponse = await fetch("http://localhost:3001/api/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: "admin@example.com",
        password: "admin123",
      }),
    });

    if (!loginResponse.ok) {
      throw new Error("Login failed");
    }

    const loginData = await loginResponse.json();
    const token = loginData.data.token;
    console.log("✅ Logged in successfully");

    // Trigger manual crawl
    const crawlResponse = await fetch(
      "http://localhost:3001/api/crawl/trigger",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({}),
      },
    );

    if (!crawlResponse.ok) {
      const error = await crawlResponse.text();
      throw new Error(`Crawl failed: ${error}`);
    }

    const crawlData = await crawlResponse.json();
    console.log("✅ Crawl completed!");
    console.log(`   Successful: ${crawlData.data.successful}`);
    console.log(`   Failed: ${crawlData.data.failed}`);

    // Check news count
    const newsResponse = await fetch("http://localhost:3001/api/news");
    const newsData = await newsResponse.json();
    console.log(`\n📰 Total news in database: ${newsData.data.total}`);
  } catch (error) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  }
}

manualCrawl();
