require("dotenv").config();
const app = require("./app");
const db = require("./config/database");
const PORT = process.env.PORT || 3000;

const httpServer = app.listen(PORT, () => {
  console.log(`Backend berjalan pada port ${PORT}`);
});

const shutdown = async () => {
  httpServer.close(async () => {
    await db.close();
    process.exit(0);
  });
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
