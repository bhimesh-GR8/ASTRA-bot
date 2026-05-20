import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  EmbedBuilder,
} from "discord.js";
import { Command } from "../types/index.js";
import { ASTRA_COLOR, SEP } from "../utils/embeds.js";
import { getLeaderboard } from "../database/index.js";
import { rankTitle } from "../types/index.js";

// Position medals for top 3
const MEDALS = ["🥇", "🥈", "🥉"];

export const command: Command = {
  data: new SlashCommandBuilder()
    .setName("leaderboard")
    .setDescription("View the top students on this server")
    .addIntegerOption(opt =>
      opt.setName("limit")
        .setDescription("How many entries to show (default 10, max 20)")
        .setRequired(false)
        .setMinValue(3)
        .setMaxValue(20)
    ) as SlashCommandBuilder,

  async execute(interaction: ChatInputCommandInteraction) {
    const limit = interaction.options.getInteger("limit") ?? 10;
    const rows  = getLeaderboard(limit) as any[];

    if (rows.length === 0) {
      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(ASTRA_COLOR)
            .setTitle("`[ LEADERBOARD ]`")
            .setDescription(`\`\`\`\n${SEP}\n  No data yet. Be the first to grind.\n${SEP}\n\`\`\``)
        ],
      });
      return;
    }

    let lines = "";
    rows.forEach((row: any, idx: number) => {
      const medal    = MEDALS[idx] ?? `  ${idx + 1}.`;
      const username = row.username.padEnd(16, " ").slice(0, 16);
      const xpStr    = String(row.xp).padStart(6, " ");
      const rank     = rankTitle(row.level);
      lines += `  ${medal} ${username} ${xpStr} XP  [${rank}]\n`;
    });

    const desc =
      `\`\`\`\n${SEP}\n` +
      `  TOP ${rows.length} STUDENTS\n` +
      `${SEP}\n\n` +
      lines +
      `\n${SEP}\n\`\`\``;

    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(ASTRA_COLOR)
          .setTitle("`[ ASTRA LEADERBOARD ]`")
          .setDescription(desc)
          .setFooter({ text: "ASTRA // XP is earned by focusing, not by asking the bot dumb questions." })
          .setTimestamp(),
      ],
    });
  },
};
