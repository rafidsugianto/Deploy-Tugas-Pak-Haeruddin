require("dotenv").config();
const fs = require("node:fs");
const path = require("node:path");
const mysql = require("mysql2/promise");

const required = ["DB_HOST", "DB_NAME", "DB_USER", "DB_PASSWORD"];
const missing = required.filter((name) => !process.env[name]);
if (missing.length) {
  console.error(`Variabel wajib belum diisi: ${missing.join(", ")}`);
  process.exit(1);
}

const sslEnabled = String(process.env.DB_SSL).toLowerCase() === "true";
const sslCa = process.env.DB_SSL_CA?.replace(/\\n/g, "\n");
const sqlPath = path.resolve(
  process.env.SQL_FILE || path.join(__dirname, "../../../database-vintagecafe.sql")
);

async function addMissingUserColumns(connection) {
  const [rows] = await connection.query(
    `SELECT COLUMN_NAME FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users'`
  );
  const columns = new Set(rows.map((row) => row.COLUMN_NAME));
  const migrations = [
    ["email", "ALTER TABLE `users` ADD COLUMN `email` VARCHAR(150) NULL UNIQUE"],
    ["otp_code", "ALTER TABLE `users` ADD COLUMN `otp_code` VARCHAR(10) NULL"],
    ["otp_expires_at", "ALTER TABLE `users` ADD COLUMN `otp_expires_at` DATETIME NULL"],
  ];

  for (const [column, statement] of migrations) {
    if (!columns.has(column)) {
      await connection.query(statement);
      console.log(`Kolom users.${column} ditambahkan.`);
    } else {
      console.log(`Kolom users.${column} sudah tersedia.`);
    }
  }
}

async function importSql() {
  if (!fs.existsSync(sqlPath)) {
    throw new Error(`File SQL tidak ditemukan: ${sqlPath}`);
  }

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    charset: "utf8mb4",
    multipleStatements: true,
    connectTimeout: 20000,
    ...(sslEnabled && {
      ssl: {
        rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== "false",
        ...(sslCa && { ca: sslCa }),
      },
    }),
  });

  try {
    const [existingTables] = await connection.query("SHOW TABLES");
    if (existingTables.length) {
      throw new Error(
        `Import dibatalkan: database sudah berisi ${existingTables.length} tabel. ` +
          "Dump menjalankan DROP TABLE; gunakan database kosong atau backup dahulu."
      );
    }

    console.log(`Mengimpor ${path.basename(sqlPath)} ke database ${process.env.DB_NAME}...`);
    await connection.query(fs.readFileSync(sqlPath, "utf8"));
    await addMissingUserColumns(connection);
    console.log("Import SQL dan migrasi users selesai.");
  } finally {
    await connection.end();
  }
}

importSql().catch((error) => {
  console.error("Import SQL gagal:", error.message);
  process.exitCode = 1;
});
