require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { ApolloServer } = require("@apollo/server");
const { expressMiddleware } = require("@as-integrations/express5");
const db = require("./config/database");
require("./models/app");
const { typeDefs, resolvers } = require("./graphql");
const { buildContext } = require("./auth/context");

const app = express();
const isProduction = process.env.NODE_ENV === "production";
const productionOrigins = ["https://rafnex.my.id", "https://www.rafnex.my.id"];
const configuredOrigins = (process.env.CORS_ORIGIN || productionOrigins.join(","))
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
const allowedOrigins = isProduction ? productionOrigins : configuredOrigins;

let apolloServer;
let initialization;

async function initializeGraphQL() {
  if (!initialization) {
    initialization = (async () => {
      await db.authenticate();
      apolloServer = new ApolloServer({
        typeDefs,
        resolvers,
        introspection: !isProduction,
        includeStacktraceInErrorResponses: !isProduction,
      });
      await apolloServer.start();
    })().catch((error) => {
      initialization = undefined;
      throw error;
    });
  }
  await initialization;
  return apolloServer;
}

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      const error = new Error("Origin tidak diizinkan oleh kebijakan CORS.");
      error.status = 403;
      return callback(error);
    },
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(express.json({ limit: "1mb" }));

app.get("/", (_req, res) => {
  res.json({
    status: "online",
    message: "Backend Sistem Manajemen Inventaris Gudang aktif.",
    graphql: "/graphql",
  });
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/graphql", async (req, res, next) => {
  try {
    const server = await initializeGraphQL();
    return expressMiddleware(server, { context: buildContext })(req, res, next);
  } catch (error) {
    return next(error);
  }
});

app.use((error, _req, res, _next) => {
  const status = Number(error.status) || 500;
  if (status >= 500) console.error("Request backend gagal:", error.message);
  res.status(status).json({
    error: isProduction && status >= 500 ? "Internal Server Error" : error.message,
  });
});

module.exports = app;
