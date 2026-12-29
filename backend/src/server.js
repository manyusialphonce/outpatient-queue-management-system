import "dotenv/config";
import { createServer } from "node:http";
import { app, sessionMiddleware } from "./app.js";
import { attachRealtime } from "./realtime.js";
import { prisma } from "./db.js";

const port = Number(process.env.PORT || 4000);
const server = createServer(app);
attachRealtime(server,sessionMiddleware);
server.listen(port, () => console.log(`OQMS API listening on :${port}`));

async function shutdown(signal) {
  console.log(`${signal}: shutting down OQMS API`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
