import axios from "axios";

console.log("🧪 Simple API Connection Test\n");

async function test() {
  const url = "http://78.39.182.49:8000/docs";

  console.log(`Testing: ${url}`);
  console.log("Timeout: 5 seconds\n");

  try {
    const response = await axios.get(url, {
      timeout: 5000,
      headers: {
        "User-Agent": "Mozilla/5.0",
      },
    });

    console.log("✅ SUCCESS!");
    console.log(`Status: ${response.status}`);
    console.log(`Content-Type: ${response.headers["content-type"]}`);
    console.log(`\nAPI is accessible!`);
  } catch (error) {
    console.log("❌ FAILED!");
    console.log(`Error: ${error.message}`);
    console.log(`Code: ${error.code}`);

    if (error.code === "ETIMEDOUT") {
      console.log("\n💡 API server is not responding or not accessible");
      console.log("   Possible reasons:");
      console.log("   1. API server is not running");
      console.log("   2. Firewall is blocking the connection");
      console.log("   3. Network routing issue");
    } else if (error.code === "ECONNREFUSED") {
      console.log(
        "\n💡 Connection refused - API server is not running on this port",
      );
    } else if (error.code === "ECONNRESET") {
      console.log("\n💡 Connection was reset - API server might be overloaded");
    }
  }
}

test();
