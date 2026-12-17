require("dotenv").config();
const { Sequelize } = require("sequelize");
const mysql2 = require("mysql2");

const parseBoolean = (value) => String(value || "").toLowerCase() === "true";
const sslEnabled = parseBoolean(process.env.DB_SSL);
const sslCa = process.env.DB_SSL_CA?.replace(/\\n/g, "\n");

const db = new Sequelize(
    process.env.DB_NAME || "defaultdb",
    process.env.DB_USER || "avnadmin",
    process.env.DB_PASSWORD || "",
    {
        host: process.env.DB_HOST || "localhost",
        port: Number(process.env.DB_PORT) || 3306,
        dialect: process.env.DB_DIALECT || "mysql",
        dialectModule: mysql2,
        logging: false,
        timezone: process.env.DB_TIMEZONE || "+07:00",
        ...(sslEnabled && {
            dialectOptions: {
                ssl: {
                    rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== "false",
                    ...(sslCa && { ca: sslCa }),
                },
            },
        }),
    }
);

module.exports = db;