import "dotenv/config";
import { Client, GatewayIntentBits, Collection } from "discord.js";
import path from "path";
import fs from "fs";
import { AstraClient, Command } from "./types/index.js";
import { registerReadyEvent } from "./events/ready.js";
import { registerInteractionEvent } from "./events/interactionCreate.js";
import { startDailyQuestionJob } from "./events/dailyQuestion.js";

async function main() {
  // Validate that required env vars exist before doing anything else
  const required = ["DISCORD_TOKEN", "DISCORD_CLIENT_ID", "OPENAI_API_KEY"];
  const missing  = required.filter(k => !process.env[k]);

  if (missing.length > 0) {
    console.error(`\n[ASTRA] Missing required environment variables:\n  ${missing.join("\n  ")}`);
    console.error("\nCopy .env.example to .env and fill in the values.\n");
    process.exit(1);
  }

  // Create the Discord client with only the intents we actually need
  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMessages,
    ],
  }) as AstraClient;

  // Attach command collection to the client
  client.commands = new Collection<string, Command>();

  // ────────────────────────────────────────────────────────────
  // Auto-load all command files from the commands/ directory
  // This way you just drop a new file in and it's registered
  // ────────────────────────────────────────────────────────────
  const commandsPath = path.join(__dirname, "commands");
  const commandFiles = fs
    .readdirSync(commandsPath)
    .filter(file => file.endsWith(".js") || file.endsWith(".ts"));

  let loaded = 0;
  for (const file of commandFiles) {
    try {
      const mod = require(path.join(commandsPath, file));
      const cmd: Command = mod.command ?? mod.default;

      if (!cmd?.data || !cmd?.execute) {
        console.warn(`[warn] ${file} is missing data or execute — skipping.`);
        continue;
      }

      client.commands.set(cmd.data.name, cmd);
      loaded++;
    } catch (err) {
      console.error(`[error] Failed to load command ${file}:`, err);
    }
  }

  console.log(`\n[ASTRA] Loaded ${loaded} commands.`);

  // ────────────────────────────────────────────────────────────
  // Register event handlers
  // ────────────────────────────────────────────────────────────
  registerReadyEvent(client);
  registerInteractionEvent(client);
  startDailyQuestionJob(client);

  // ────────────────────────────────────────────────────────────
  // Graceful shutdown — clean up SQLite connection on exit
  // ────────────────────────────────────────────────────────────
  const shutdown = (signal: string) => {
    console.log(`\n[ASTRA] Received ${signal}. Shutting down gracefully...`);
    client.destroy();
    process.exit(0);
  };

  process.on("SIGINT",  () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));

  // Unhandled rejections — log them but don't crash the bot
  process.on("unhandledRejection", (reason) => {
    console.error("[ASTRA] Unhandled rejection:", reason);
  });

  // Log in — this is the point of no return
  await client.login(process.env.DISCORD_TOKEN);
}

main().catch(err => {
  console.error("[ASTRA] Fatal startup error:", err);
  process.exit(1);
});
