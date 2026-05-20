import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  EmbedBuilder,
} from "discord.js";
import { Command } from "../types/index.js";
import { ASTRA_COLOR, SEP } from "../utils/embeds.js";
import { getOrCreateUser } from "../database/index.js";
import { rankTitle } from "../types/index.js";

// Fun streak commentary — ASTRA's personality shines here
function streakComment(streak: number): string {
  if (streak === 0)  return "Zero days. Even I'm disappointed.";
  if (streak === 1)  return "Day 1. Everyone starts somewhere.";
  if (streak <= 3)   return "Getting started. Don't break it now.";
  if (streak <= 7)   return "One week in. You're not just vibing anymore.";
  if (streak <= 14)  return "Two weeks of consistency. Respect.";
  if (streak <= 30)  return "A whole month. The syllabus should be scared.";
  if (streak <= 60)  return "Two months. You're built different.";
  if (streak <= 100) return "Triple digits incoming. Absolute menace.";
  return "100+ days. You don't need an AI, you ARE the AI.";
}

// Flame emojis that grow with streak length — visual feedback
function streakFlame(streak: number): string {
  if (streak === 0)  return "❄️";
  if (streak <= 3)   return "🔥";
  if (streak <= 7)   return "🔥🔥";
  if (streak <= 14)  return "🔥🔥🔥";
  if (streak <= 30)  return "🔥🔥🔥🔥";
  return "🔥🔥🔥🔥🔥";
}

export const command: Command = {
  data: new SlashCommandBuilder()
    .setName("streak")
    .setDescription("Check your current study streak")
    .addUserOption(opt =>
      opt.setName("user")
        .setDescription("Check another user's streak")
        .setRequired(false)
    ) as SlashCommandBuilder,

  async execute(interaction: ChatInputCommandInteraction) {
    const target   = interaction.options.getUser("user") ?? interaction.user;
    const userData = getOrCreateUser(target.id, target.username) as any;

    const streak  = userData.streak ?? 0;
    const level   = userData.level  ?? 0;
    const rank    = rankTitle(level);
    const flame   = streakFlame(streak);
    const comment = streakComment(streak);

    const desc =
      `\`\`\`\n${SEP}\n` +
      `  STREAK REPORT\n` +
      `  USER : ${target.username.toUpperCase()}\n` +
      `${SEP}\n\n` +
      `  CURRENT STREAK : ${streak} DAY${streak !== 1 ? "S" : ""}\n` +
      `  RANK           : ${rank}\n` +
      `  LEVEL          : ${level}\n\n` +
      `  "${comment}"\n` +
      `${SEP}\n\`\`\``;

    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(streak > 0 ? ASTRA_COLOR : 0x666666)
          .setTitle(`\`[ STREAK // ${flame} ]\``)
          .setDescription(desc)
          .setFooter({ text: "ASTRA // Study every day. No exceptions." })
          .setTimestamp(),
      ],
    });
  },
};
