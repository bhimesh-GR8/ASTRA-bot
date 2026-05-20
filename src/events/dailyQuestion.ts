import cron from "node-cron";
import { Client, EmbedBuilder, TextChannel } from "discord.js";
import { generateDailyQuestion } from "../utils/openai.js";
import { saveDailyQuestion } from "../database/index.js";
import { ASTRA_COLOR, SEP } from "../utils/embeds.js";

// Subjects to rotate through for daily questions
const DAILY_SUBJECTS = [
  "Mathematics (9709)",
  "Physics (9702)",
  "Chemistry (9701)",
  "Computer Science (9618)",
  "Biology (9700)",
  "Economics (9708)",
];

let subjectIndex = 0;

export function startDailyQuestionJob(client: Client): void {
  const channelId = process.env.DAILY_QUESTION_CHANNEL_ID;

  if (!channelId) {
    console.warn("[cron] DAILY_QUESTION_CHANNEL_ID not set — daily questions disabled.");
    return;
  }

  // Runs at 08:00 UTC every day
  cron.schedule("0 8 * * *", async () => {
    try {
      // Rotate through subjects
      const subject = DAILY_SUBJECTS[subjectIndex % DAILY_SUBJECTS.length];
      subjectIndex++;

      console.log(`[cron] Generating daily question for: ${subject}`);

      const { question, answer, difficulty } = await generateDailyQuestion(subject);
      const questionId = saveDailyQuestion(subject, question, answer, difficulty);

      const channel = await client.channels.fetch(channelId);
      if (!channel || !(channel instanceof TextChannel)) {
        console.error("[cron] Daily question channel not found or not a text channel.");
        return;
      }

      const diffEmoji: Record<string, string> = {
        easy:   "🟢 EASY",
        medium: "🟡 MEDIUM",
        hard:   "🔴 HARD",
      };

      const desc =
        `\`\`\`\n${SEP}\n` +
        `  DAILY QUESTION — ${new Date().toLocaleDateString("en-GB", { weekday: "long", month: "long", day: "numeric" }).toUpperCase()}\n` +
        `  SUBJECT    : ${subject}\n` +
        `  DIFFICULTY : ${diffEmoji[difficulty] ?? difficulty.toUpperCase()}\n` +
        `${SEP}\n\n` +
        `${question}\n\n` +
        `${SEP}\n` +
        `  Use /daily answer:<your answer> to submit.\n` +
        `  Correct answers earn +50 XP.\n` +
        `\`\`\``;

      await channel.send({
        content: "@everyone",
        embeds: [
          new EmbedBuilder()
            .setColor(ASTRA_COLOR)
            .setTitle("`[ DAILY QUESTION ]`")
            .setDescription(desc)
            .setFooter({ text: "ASTRA // One question. Every day. No excuses." })
            .setTimestamp(),
        ],
      });

      console.log(`[cron] Daily question posted (ID: ${questionId})`);
    } catch (err) {
      console.error("[cron] Failed to post daily question:", err);
    }
  }, {
    timezone: "UTC",
  });

  console.log("[cron] Daily question job scheduled for 08:00 UTC.");
}
