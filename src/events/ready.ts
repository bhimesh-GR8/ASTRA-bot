import { Client, ActivityType } from "discord.js";
import { seedExamDates } from "../database/index.js";

export function registerReadyEvent(client: Client): void {
  client.once("ready", (c) => {
    console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
    console.log(`  ASTRA ONLINE`);
    console.log(`  Logged in as: ${c.user.tag}`);
    console.log(`  Servers: ${c.guilds.cache.size}`);
    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`);

    // Seed the exam dates table if it's empty
    seedExamDates();

    // Rotate status messages — feels alive
    const statuses = [
      "past papers",
      "mark schemes",
      "A-Level students suffer",
      "/help for commands",
      "9709 P3 be like 💀",
    ];

    let statusIndex = 0;

    // Set initial status
    c.user.setActivity(statuses[0], { type: ActivityType.Watching });

    // Rotate every 30 seconds
    setInterval(() => {
      statusIndex = (statusIndex + 1) % statuses.length;
      c.user.setActivity(statuses[statusIndex], { type: ActivityType.Watching });
    }, 30_000);
  });
}
