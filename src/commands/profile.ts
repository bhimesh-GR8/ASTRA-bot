import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  EmbedBuilder,
} from "discord.js";
import { Command } from "../types/index.js";
import { errorEmbed, ASTRA_COLOR, SEP } from "../utils/embeds.js";
import { getOrCreateUser, db } from "../database/index.js";
import { xpBar, rankTitle, levelFromXp, xpForLevel } from "../types/index.js";

export const command: Command = {
  data: new SlashCommandBuilder()
    .setName("profile")
    .setDescription("View your ASTRA study profile")
    .addUserOption(opt =>
      opt.setName("user")
        .setDescription("Check someone else's profile (default: yourself)")
        .setRequired(false)
    ) as SlashCommandBuilder,

  async execute(interaction: ChatInputCommandInteraction) {
    const target = interaction.options.getUser("user") ?? interaction.user;

    // Make sure they exist in the db
    const userData = getOrCreateUser(target.id, target.username) as any;

    // Get total focus session time
    const focusStats = db.prepare(`
      SELECT
        COUNT(*) as total_sessions,
        COALESCE(SUM(duration_minutes), 0) as total_minutes
      FROM focus_sessions
      WHERE user_id = ? AND completed = 1
    `).get(target.id) as any;

    // Get their rank on the leaderboard
    const rankRow = db.prepare(`
      SELECT COUNT(*) + 1 as position
      FROM users
      WHERE xp > (SELECT xp FROM users WHERE id = ?)
    `).get(target.id) as any;

    const level      = userData.level;
    const xp         = userData.xp;
    const streak     = userData.streak;
    const rank       = rankTitle(level);
    const xpNeeded   = xpForLevel(level + 1);
    const xpCurrent  = xp - xpForLevel(level);
    const xpRange    = xpNeeded - xpForLevel(level);
    const bar        = xpBar(Math.max(0, xpCurrent), Math.max(1, xpRange));

    const hours      = Math.floor(focusStats.total_minutes / 60);
    const mins       = focusStats.total_minutes % 60;
    const focusStr   = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;

    const desc =
      `\`\`\`\n${SEP}\n` +
      `  [ ASTRA PROFILE ]\n` +
      `${SEP}\n` +
      `  USER   : ${target.username.toUpperCase()}\n` +
      `  RANK   : ${rank}\n` +
      `  LEVEL  : ${level}\n` +
      `  XP     : ${bar}\n` +
      `  STREAK : ${streak} DAY${streak !== 1 ? "S" : ""}\n` +
      `\n` +
      `  FOCUS TIME   : ${focusStr}\n` +
      `  SESSIONS     : ${focusStats.total_sessions}\n` +
      `  LEADERBOARD  : #${rankRow.position}\n` +
      `${SEP}\n\`\`\``;

    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(ASTRA_COLOR)
          .setTitle("`[ ASTRA STATUS ]`")
          .setDescription(desc)
          .setThumbnail(target.displayAvatarURL())
          .setFooter({ text: "ASTRA // Keep grinding." })
          .setTimestamp(),
      ],
    });
  },
};
