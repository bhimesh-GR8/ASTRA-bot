import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  EmbedBuilder,
} from "discord.js";
import { Command } from "../types/index.js";
import { ASTRA_COLOR, errorEmbed, SEP } from "../utils/embeds.js";
import { getTodaysQuestion, recordDailyAnswer, addXp, getOrCreateUser } from "../database/index.js";

export const command: Command = {
  data: new SlashCommandBuilder()
    .setName("daily")
    .setDescription("View today's daily question and submit your answer")
    .addStringOption(opt =>
      opt.setName("answer")
        .setDescription("Submit your answer (optional — view only if omitted)")
        .setRequired(false)
    ) as SlashCommandBuilder,

  async execute(interaction: ChatInputCommandInteraction) {
    const answerInput = interaction.options.getString("answer") ?? null;
    const question    = getTodaysQuestion() as any;

    if (!question) {
      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(ASTRA_COLOR)
            .setTitle("`[ DAILY QUESTION ]`")
            .setDescription(
              `\`\`\`\n${SEP}\n` +
              `  No daily question posted yet today.\n` +
              `  Check back later or ask an admin to run /postdaily.\n` +
              `${SEP}\n\`\`\``
            )
            .setFooter({ text: "ASTRA // Questions post at 08:00 UTC daily." })
        ],
        ephemeral: true,
      });
      return;
    }

    // If they're just viewing (no answer submitted)
    if (!answerInput) {
      const diffEmoji: Record<string, string> = {
        easy: "🟢 EASY",
        medium: "🟡 MEDIUM",
        hard: "🔴 HARD",
      };

      const desc =
        `\`\`\`\n${SEP}\n` +
        `  DAILY QUESTION\n` +
        `  SUBJECT    : ${question.subject.toUpperCase()}\n` +
        `  DIFFICULTY : ${diffEmoji[question.difficulty] ?? question.difficulty}\n` +
        `${SEP}\n\n` +
        `${question.question}\n\n` +
        `${SEP}\n` +
        `  Use /daily answer:<your answer> to submit.\n` +
        `  Correct answers earn +50 XP.\n` +
        `\`\`\``;

      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(ASTRA_COLOR)
            .setTitle("`[ DAILY QUESTION ]`")
            .setDescription(desc)
            .setFooter({ text: "ASTRA // One question a day keeps failure away. Probably." })
            .setTimestamp(),
        ],
      });
      return;
    }

    // They submitted an answer — check it using a basic fuzzy match
    // In a real bot you'd use the AI to evaluate this; here we do a simple check
    getOrCreateUser(interaction.user.id, interaction.user.username);

    const correctAnswer = question.answer.toLowerCase();
    const userAnswer    = answerInput.toLowerCase().trim();

    // Check if the user's answer contains the key parts of the correct answer
    const keywords = correctAnswer
      .split(/\s+/)
      .filter((w: string) => w.length > 4); // only significant words

    const matchCount = keywords.filter((kw: string) => userAnswer.includes(kw)).length;
    const isCorrect  = matchCount >= Math.ceil(keywords.length * 0.5); // 50% keyword match

    recordDailyAnswer(question.id, interaction.user.id, isCorrect);

    if (isCorrect) {
      const { newXp, leveledUp, newLevel } = addXp(interaction.user.id, 50);

      const desc =
        `\`\`\`\n${SEP}\n` +
        `  ANSWER ACCEPTED\n` +
        `${SEP}\n\n` +
        `  YOUR ANSWER   : ${answerInput.slice(0, 100)}\n\n` +
        `  MODEL ANSWER  :\n  ${question.answer}\n\n` +
        `  XP EARNED     : +50 XP\n` +
        (leveledUp ? `  LEVEL UP      : → ${newLevel}\n` : "") +
        `${SEP}\n\`\`\``;

      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0x00ff88)
            .setTitle("`[ CORRECT ]`")
            .setDescription(desc)
            .setFooter({ text: "ASTRA // That's the one. Come back tomorrow." })
            .setTimestamp(),
        ],
      });
    } else {
      const desc =
        `\`\`\`\n${SEP}\n` +
        `  INCORRECT\n` +
        `${SEP}\n\n` +
        `  YOUR ANSWER   : ${answerInput.slice(0, 100)}\n\n` +
        `  MODEL ANSWER  :\n  ${question.answer}\n\n` +
        `  XP EARNED     : +0 XP\n` +
        `  Better luck tomorrow.\n` +
        `${SEP}\n\`\`\``;

      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0xff4444)
            .setTitle("`[ INCORRECT ]`")
            .setDescription(desc)
            .setFooter({ text: "ASTRA // Read the model answer. Understand why." })
            .setTimestamp(),
        ],
        ephemeral: true,
      });
    }
  },
};
