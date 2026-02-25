// تست sanitization برای ID های خبر

function sanitizeId(originalId, index) {
  if (!originalId) {
    return `news_${Date.now()}_${index}`;
  }

  const timestamp = Date.now();

  // گرفتن بخشی از originalId برای خوانایی (فقط حروف و اعداد انگلیسی)
  const cleanPart = originalId
    .replace(/^https?:\/\//, "")
    .replace(/[^a-zA-Z0-9]/g, "_")
    .substring(0, 30);

  // ترکیب timestamp، index و بخشی از ID اصلی
  return `news_${timestamp}_${index}_${cleanPart}`;
}

console.log("🧪 Testing ID Sanitization\n");
console.log("=".repeat(80));

// نمونه ID های واقعی از لاگ
const testIds = [
  "www.mehrnews.com_news_6758550_%D8%AA%D8%A7%DA%A9%DB%8C%D8%AF-%D8%A7%D8%AA%D8%AD%D8%A7%D8%AF%DB%8C%D9%87-%D8%A7%D8%B1%D9%88%D9%BE%D8%A7-%D8%A8%D8%B1-%D8%AA%D8%AF%D8%A7%D9%88%D9%85-%D9%81%D8%B4%D8%A7%D8",
  "www.irna.ir_news_86086469_%D8%AA%D9%85%D8%B1%DB%8C%D9%86-%D8%A7%D8%B3%D8%AA%D9%82%D9%84%D8%A7%D9%84",
  "https://www.mehrnews.com/news/6758348",
  "www.tasnimnews.com/fa/news/1404/12/05/3189456",
  "",
  null,
];

testIds.forEach((id, index) => {
  const sanitized = sanitizeId(id, index);

  console.log(`\nTest ${index + 1}:`);
  console.log(`Original: ${id || "(empty)"}`);
  console.log(`Sanitized: ${sanitized}`);
  console.log(`Length: ${sanitized.length} chars`);

  // بررسی کاراکترهای غیرمجاز
  const hasInvalidChars = /[^a-zA-Z0-9_]/.test(sanitized);
  console.log(`Valid for filename: ${hasInvalidChars ? "❌ NO" : "✅ YES"}`);

  // بررسی طول
  const isShortEnough = sanitized.length < 100;
  console.log(`Short enough: ${isShortEnough ? "✅ YES" : "❌ NO"}`);

  console.log("-".repeat(80));
});

console.log("\n✨ Test completed\n");

// تست یکتایی
console.log("🔍 Testing Uniqueness\n");
console.log("=".repeat(80));

const sameId = "www.mehrnews.com_news_6758550";
const ids = [];

for (let i = 0; i < 5; i++) {
  const sanitized = sanitizeId(sameId, i);
  ids.push(sanitized);
  console.log(`${i + 1}. ${sanitized}`);
}

const uniqueIds = new Set(ids);
console.log(`\nTotal: ${ids.length}, Unique: ${uniqueIds.size}`);
console.log(
  uniqueIds.size === ids.length ? "✅ All unique" : "❌ Duplicates found",
);
