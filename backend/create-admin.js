import pg from "pg";
import bcrypt from "bcryptjs";

const { Client } = pg;

async function createAdmin() {
  const client = new Client({
    host: "localhost",
    port: 5432,
    user: "postgres",
    password: "Aa@123456@",
    database: "news_intelligence",
  });

  try {
    await client.connect();
    console.log("✅ Connected to database");

    // Check if admin exists
    const checkQuery = "SELECT id, email, role FROM users WHERE email = $1";
    const checkResult = await client.query(checkQuery, ["admin@example.com"]);

    if (checkResult.rows.length > 0) {
      const user = checkResult.rows[0];
      console.log(`\n✅ Admin user already exists:`);
      console.log(`   Email: ${user.email}`);
      console.log(`   Role: ${user.role}`);
      console.log(`   ID: ${user.id}`);

      // Update role to admin if not already
      if (user.role !== "admin") {
        await client.query("UPDATE users SET role = $1 WHERE id = $2", [
          "admin",
          user.id,
        ]);
        console.log(`   ✅ Role updated to admin`);
      }
    } else {
      // Create admin user
      const password = "admin123";
      const hashedPassword = await bcrypt.hash(password, 12);

      const insertQuery = `
        INSERT INTO users (name, email, password_hash, role, is_active)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id, name, email, role
      `;

      const result = await client.query(insertQuery, [
        "Admin User",
        "admin@example.com",
        hashedPassword,
        "admin",
        true,
      ]);

      const user = result.rows[0];
      console.log(`\n✅ Admin user created:`);
      console.log(`   Name: ${user.name}`);
      console.log(`   Email: ${user.email}`);
      console.log(`   Role: ${user.role}`);
      console.log(`   ID: ${user.id}`);
    }

    console.log(`\n🔑 Login credentials:`);
    console.log(`   Email: admin@example.com`);
    console.log(`   Password: admin123`);

    await client.end();
    console.log("\n✅ Complete!");
  } catch (error) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  }
}

createAdmin();
