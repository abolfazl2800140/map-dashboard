import axios from "axios";

const API_URL = "http://78.39.182.49:8000/analyze";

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

const problematicId =
  "www.mehrnews.com_news_6758550_%D8%AA%D8%A7%DA%A9%DB%8C%D8%AF-%D8%A7%D8%AA%D8%AD%D8%A7%D8%AF%DB%8C%D9%87";
const sanitizedId = sanitizeId(problematicId, 0);

console.log("🧪 Testing Single News with Problematic ID\n");
console.log("Original ID:", problematicId);
console.log("Sanitized ID:", sanitizedId);
console.log("Length:", sanitizedId.length, "chars");
console.log();

const news = {
  id: sanitizedId,
  title: "تاکید اتحادیه اروپا بر تداوم فشار",
  description: "توضیحات خبر",
  content: "محتوای کامل خبر",
  source: "rss",
  channel: "مهر",
  publishedAt: new Date().toISOString(),
};

console.log("📤 Sending to API...\n");

try {
  const startTime = Date.now();

  const response = await axios.post(
    API_URL,
    { news: [news] },
    {
      headers: {
        "Content-Type": "application/json",
      },
      timeout: 120000, // 2 minutes
    },
  );

  const duration = Date.now() - startTime;

  console.log("✅ SUCCESS!");
  console.log(`⏱️  Duration: ${duration}ms`);
  console.log(`📊 Status: ${response.status}`);
  console.log(`📝 Response:`, JSON.stringify(response.data, null, 2));
} catch (error) {
  console.log("❌ FAILED!");
  console.log(`Error: ${error.message}`);

  if (error.response) {
    console.log(`Status: ${error.response.status}`);
    console.log(`Response:`, error.response.data);
  }
}
