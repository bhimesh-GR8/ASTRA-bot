import "dotenv/config";
import { REST, Routes } from "discord.js";
import path from "path";
import fs from "fs";

// Collect all command data for registration
async function loadCommandData() {
  const commandsPath = path.join(__dirname, "commands");
  const files = fs.readdirSync(commandsPath).filter(f => f.endsWith(".ts") || f.endsWith(".js"));

  const commandData: any[] = [];

  for (const file of files) {
    try {
      const mod = require(path.join(commandsPath, file));
      const cmd = mod.command ?? mod.default;
      if (cmd?.data) {
        commandData.push(cmd.data.toJSON());
        console.log(`  ✓ Loaded: /${cmd.data.name}`);
      }
    } catch (err) {
      console.error(`  ✗ Failed to load ${file}:`, err);
    }
  }

  return commandData;
}

async function deploy() {
  const token    = process.env.DISCORD_TOKEN;
  const clientId = process.env.DISCORD_CLIENT_ID;

  if (!token || !clientId) {
    console.error("Missing DISCORD_TOKEN or DISCORD_CLIENT_ID in .env");
    process.exit(1);
  }

  console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("  ASTRA — Command Deployment");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");

  console.log("Loading commands...");
  const commandData = await loadCommandData();

  console.log(`\nDeploying ${commandData.length} commands to Discord...\n`);

  const rest = new REST({ version: "10" }).setToken(token);

  try {
    await rest.put(
      Routes.applicationCommands(clientId),
      { body: commandData }
    );

    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log(`  ✓ ${commandData.length} commands deployed globally.`);
    console.log("  (Global commands may take up to 1 hour to propagate)");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");
  } catch (err) {
    console.error("Deployment failed:", err);
    process.exit(1);
  }
}

deploy();
