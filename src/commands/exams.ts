import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  EmbedBuilder,
} from "discord.js";
import { Command } from "../types/index.js";
import { errorEmbed, ASTRA_COLOR, SEP } from "../utils/embeds.js";
import { getUpcomingExams } from "../database/index.js";

// Motivational lines — randomly picked per response
const MOTIVATIONAL: string[] = [
  "Every day counts. Stop scrolling.",
  "The grind now, the glory later.",
  "Your future self is watching. Don't embarrass them.",
  "Papers won't do themselves. Unfortunately.",
  "Tick tock. The syllabus isn't shrinking.",
  "Sleep is for after exams. Almost.",
  "One more paper. Then one more. That's the game.",
];

function randomMotivation(): string {
  return MOTIVATIONAL[Math.floor(Math.random() * MOTIVATIONAL.length)];
}

function daysUntil(dateStr: string): number {
  const examDate = new Date(dateStr);
  const now      = new Date();
  // Zero out time so we compare by calendar day only
  examDate.setHours(0, 0, 0, 0);
  now.setHours(0, 0, 0, 0);
  return Math.ceil((examDate.getTime() - now.getTime()) / 86_400_000);
}

function urgencyBar(days: number): string {
  // Shows how close the exam is as a visual bar
  if (days <= 0)  return "[ EXAM TODAY ]";
  if (days <= 3)  return "🔴 CRITICAL";
  if (days <= 7)  return "🟠 THIS WEEK";
  if (days <= 14) return "🟡 SOON";
  if (days <= 30) return "🟢 OK";
  return "⚪ PLENTY OF TIME";
}

export const command: Command = {
  data: new SlashCommandBuilder()
    .setName("exams")
    .setDescription("Show upcoming CAIE exam dates and countdowns")
    .addStringOption(opt =>
      opt.setName("subject")
        .setDescription("Filter by subject code (e.g. 9709) — optional")
        .setRequired(false)
    ) as SlashCommandBuilder,

  async execute(interaction: ChatInputCommandInteraction) {
    const subjectFilter = interaction.options.getString("subject")?.toLowerCase() ?? null;

    let exams = getUpcomingExams(15);

    // Filter if a subject was specified
    if (subjectFilter) {
      exams = exams.filter(
        (e: any) =>
          e.subject_code.toLowerCase().includes(subjectFilter) ||
          e.subject_name.toLowerCase().includes(subjectFilter)
      );
    }

    if (exams.length === 0) {
      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(ASTRA_COLOR)
            .setTitle("`[ EXAM COUNTDOWN ]`")
            .setDescription(
              `\`\`\`\n${SEP}\n  No upcoming exams found.\n` +
              (subjectFilter ? `  Try a different subject code.\n` : `  The database may need updating.\n`) +
              `${SEP}\n\`\`\``
            )
            .setFooter({ text: "ASTRA // Dates seed from /data/astra.db" })
        ],
        ephemeral: true,
      });
      return;
    }

    // Build a line per exam
    let examLines = "";
    for (const exam of exams as any[]) {
      const days   = daysUntil(exam.exam_date);
      const label  = days <= 0 ? "TODAY" : days === 1 ? "TOMORROW" : `${days} DAYS`;
      const urgency = urgencyBar(days);
      examLines +=
        `  ${exam.subject_code} ${exam.subject_name} ${exam.paper}\n` +
        `  ${exam.exam_date}  ·  ${label}  ${urgency}\n\n`;
    }

    const desc =
      `\`\`\`\n${SEP}\n` +
      `  EXAM COUNTDOWN\n` +
      `${SEP}\n\n` +
      examLines.trimEnd() + "\n" +
      `${SEP}\n` +
      `  "${randomMotivation()}"\n` +
      `\`\`\``;

    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(ASTRA_COLOR)
          .setTitle("`[ ASTRA // EXAM DATES ]`")
          .setDescription(desc)
          .setFooter({ text: "ASTRA // Dates are approximate — always verify with CAIE." })
          .setTimestamp(),
      ],
    });
  },
};
