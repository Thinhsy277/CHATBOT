const mysql = require("mysql2");
const fs = require("fs");
const path = require("path");
require("dotenv").config();

const DB_NAME = process.env.DB_NAME || "school_chatbot";
const DB_HOST = process.env.DB_HOST || "localhost";
const DB_USER = process.env.DB_USER || "root";
const DB_PASSWORD = process.env.DB_PASSWORD || "";

const connection = mysql.createConnection({
    host: DB_HOST,
    user: DB_USER,
    password: DB_PASSWORD,
    multipleStatements: true,
    charset: "utf8mb4"
});

function runSchemaQueries() {
    const schemaPath = path.join(__dirname, "sql", "schema.sql");
    if (!fs.existsSync(schemaPath)) {
        console.warn("⚠ Không tìm thấy file schema.sql để khởi tạo database.");
        return Promise.resolve();
    }

    const schemaSql = fs.readFileSync(schemaPath, "utf8");
    return new Promise((resolve, reject) => {
        connection.query(schemaSql, (err) => {
            if (err) {
                return reject(err);
            }
            resolve();
        });
    });
}

connection.connect(async (err) => {
    if (err) {
        console.error("❌ Lỗi kết nối MySQL:", err);
        return;
    }

    console.log("✔ Đã kết nối MySQL");

    try {
        await new Promise((resolve, reject) => {
            connection.query(
                `CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
                (error) => (error ? reject(error) : resolve())
            );
        });
        console.log(`✔ Database '${DB_NAME}' đã sẵn sàng.`);

        await new Promise((resolve, reject) => {
            connection.changeUser({ database: DB_NAME }, (error) => (error ? reject(error) : resolve()));
        });
        console.log(`✔ Đã chọn database ${DB_NAME}`);

        await runSchemaQueries();
        console.log("✔ Database schema đã được áp dụng.");
    } catch (schemaError) {
        console.error("❌ Lỗi khởi tạo database:", schemaError);
    }
});

module.exports = connection;
