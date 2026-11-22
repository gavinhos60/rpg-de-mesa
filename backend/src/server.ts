import express from "express";
import cors from "cors";
import http from "http";
import "dotenv/config";

import authRoutes from "./routes/auth.routes";
import charactersRoutes from "./routes/characters.routes";
import monstersRoutes from "./routes/monsters.routes";
import usersRoutes from "./routes/users.routes";
import campaignsRoutes from "./routes/campaigns.routes";
import campaignMembersRoutes from "./routes/campaign-members.routes";
import sessionsRoutes from "./routes/sessions.routes";
import papirosRoutes from "./routes/papiros.routes";
import mercadoRoutes from "./routes/mercado.routes";
import notesRoutes from "./routes/notes.routes";

import { prisma } from "./lib/prisma";
import { authMiddleware } from "./middleware/auth.middleware";
import { attachGameSocket } from "./socket/game.gateway";

const app = express();
const server = http.createServer(app);

app.use(cors());
app.use(express.json({ limit: "12mb" }));

app.get("/", (_req, res) => {
  res.json({
    message: "RPG API funcionando!",
  });
});

app.use("/auth", authRoutes);
app.use("/characters", charactersRoutes);
app.use("/monsters", monstersRoutes);
app.use("/users", authMiddleware, usersRoutes);
app.use("/campaigns", authMiddleware, campaignsRoutes);
app.use("/campaigns", authMiddleware, campaignMembersRoutes);
app.use(
  "/campaigns/:campaignId/sessions",
  authMiddleware,
  sessionsRoutes
);
app.use(
  "/campaigns/:campaignId/papiros",
  authMiddleware,
  papirosRoutes
);
app.use(
  "/campaigns/:campaignId/mercado",
  authMiddleware,
  mercadoRoutes
);
app.use(
  "/campaigns/:campaignId/notes",
  authMiddleware,
  notesRoutes
);

app.get("/api/debug/db-latency", async (_req, res) => {
  const start = performance.now();

  try {
    await prisma.$queryRaw`SELECT 1`;

    const end = performance.now();

    res.json({
      success: true,
      database: "Neon PostgreSQL",
      latencyMs: Number((end - start).toFixed(2)),
      server: "Render Virginia",
    });
  } catch (error) {
    const end = performance.now();

    res.status(500).json({
      success: false,
      latencyMs: Number((end - start).toFixed(2)),
      error: error instanceof Error ? error.message : String(error),
    });
  }
});

attachGameSocket(server);

const port = Number(process.env.PORT) || 3000;
server.listen(port, () => {
  console.log(`🚀 API rodando na porta ${port}`);
});
