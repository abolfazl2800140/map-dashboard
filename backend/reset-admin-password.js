import pg from "pg";
import bcrypt from "bcryptjs";

const { Client } = pg;

async function resetAdminPassword() {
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

    const email = "admin@example.com";
    const newPassword = "admin123";

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 12);

    // Update password
    const result = await client.query(
      `UPDATE users 
       SET password_hash = $1, role = 'admin', is_active = true 
       WHERE email = $2
       RETURNING id, name, email, role`,
      [hashedPassword, email],
    );

    if (result.rows.length === 0) {
      console.log("❌ Admin user not found");
    } else {
      const user = result.rows[0];
      console.log(`\n✅ Password reset successfully:`);
      console.log(`   Name: ${user.name}`);
      console.log(`   Email: ${user.email}`);
      console.log(`   Role: ${user.role}`);
      console.log(`   ID: ${user.id}`);
      console.log(`\n🔑 New credentials:`);
      console.log(`   Email: ${email}`);
      console.log(`   Password: ${newPassword}`);
    }

    await client.end();
    console.log("\n✅ Complete!");
  } catch (error) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  }
}

resetAdminPassword();
