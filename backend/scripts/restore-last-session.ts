/**
 * Emergência: reativa a última GameSession CLOSED de uma campanha.
 *
 * Uso (na pasta backend, com DATABASE_URL da produção):
 *   npx tsx scripts/restore-last-session.ts <campaignId> [closedSessionId]
 */
import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient();

async function main() {
  const campaignId = Number(process.argv[2]);
  const closedSessionId = process.argv[3]
    ? Number(process.argv[3])
    : undefined;

  if (!campaignId || Number.isNaN(campaignId)) {
    console.error(
      "Uso: npx tsx scripts/restore-last-session.ts <campaignId> [closedSessionId]"
    );
    process.exit(1);
  }

  const closed = closedSessionId
    ? await prisma.gameSession.findFirst({
        where: { id: closedSessionId, campaignId, status: "CLOSED" },
      })
    : await prisma.gameSession.findFirst({
        where: { campaignId, status: "CLOSED" },
        orderBy: { updatedAt: "desc" },
      });

  if (!closed) {
    console.error("Nenhuma sessão CLOSED encontrada para restaurar.");
    process.exit(1);
  }

  if (!closed.state) {
    console.error(`Sessão #${closed.id} não tem state salvo.`);
    process.exit(1);
  }

  const actives = await prisma.gameSession.findMany({
    where: { campaignId, status: "ACTIVE" },
    select: { id: true },
  });

  console.log(
    `Campanha ${campaignId}: fechando ACTIVE [${actives.map((s) => s.id).join(", ")}], reabrindo #${closed.id}…`
  );

  await prisma.gameSession.updateMany({
    where: { campaignId, status: "ACTIVE" },
    data: { status: "CLOSED" },
  });

  await prisma.gameSession.update({
    where: { id: closed.id },
    data: { status: "ACTIVE" },
  });

  console.log(`OK — mesa #${closed.id} está ACTIVE. Peça F5 na sala de jogo.`);
  if (actives.length > 0) {
    console.log(
      `(A sessão nova #${actives[0]!.id} ficou CLOSED e pode ser ignorada.)`
    );
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());