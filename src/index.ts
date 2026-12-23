import "dotenv/config";
import { app } from "./app";
import { connectDB } from "./lib/db";

const port = Number(process.env.PORT ?? 5000);

async function start(): Promise<void> {
  await connectDB();
  app.listen(port, () => {
    console.log(`turf-server listening on port ${port}`);
  });
}

start().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
