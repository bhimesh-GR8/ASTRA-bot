import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  EmbedBuilder,
} from "discord.js";
import { Command } from "../types/index.js";
import { errorEmbed, ASTRA_COLOR, SEP } from "../utils/embeds.js";
import { resolveSubject, fuzzySubject } from "../utils/papers.js";
import { ask } from "../utils/openai.js";

export const command: Command = {
  data: new SlashCommandBuilder()
    .setName("revise")
    .setDescription("Spin the revision roulette — random topic, random challenge")
    .addStringOption(opt =>
      opt.setName("subject")
        .setDescription("Subject to spin for (e.g. math, chemistry, cs)")
        .setRequired(true)
    )
    .addStringOption(opt =>
      opt.setName("difficulty")
        .setDescription("Difficulty level (default: random)")
        .setRequired(false)
        .addChoices(
          { name: "Easy", value: "easy" },
          { name: "Medium", value: "medium" },
          { name: "Hard", value: "hard" },
          { name: "Murderous — why do you hate yourself?", value: "hard" }
        )
    ) as SlashCommandBuilder,

  async execute(interaction: ChatInputCommandInteraction) {
    const subjectInput = interaction.options.getString("subject", true);
    const difficulty   = interaction.options.getString("difficulty") ?? "random";

    let subject = resolveSubject(subjectInput) ?? fuzzySubject(subjectInput);

    if (!subject) {
      await interaction.reply({
        embeds: [errorEmbed(`Unknown subject: "${subjectInput}". Try: math, phy, chem, cs, bio`)],
        ephemeral: true,
      });
      return;
    }

    await interaction.deferReply();

    try {
      const difficultyStr = difficulty === "random"
        ? ["easy", "medium", "hard"][Math.floor(Math.random() * 3)]
        : difficulty;

      const prompt = `
You are generating a revision roulette challenge for a Cambridge A-Level ${subject.name} student.
Difficulty: ${difficultyStr}

Output ONLY a JSON object (no markdown, no explanation):
{
  "topic": "specific topic name (e.g. Integration by Parts)",
  "challenge": "what they must do (e.g. Solve 2 questions in 15 minutes)",
  "question": "an actual exam-style question for this topic",
  "difficulty": "${difficultyStr}",
  "time_minutes": <number — how many minutes to attempt>,
  "tip": "one quick exam tip for this topic"
}
      `.trim();

      const raw  = await ask(prompt);
      let parsed: any = {};

      try {
        // Strip any accidental markdown backticks
        const clean = raw.replace(/```json|```/g, "").trim();
        parsed = JSON.parse(clean);
      } catch {
        // AI didn't return clean JSON — fallback gracefully
        parsed = {
          topic: `${subject.name} — Random Topic`,
          challenge: "Attempt 2 past paper questions on this topic",
          question: raw.slice(0, 300),
          difficulty: difficultyStr,
          time_minutes: 20,
          tip: "Check the mark scheme after every attempt.",
        };
      }

      const diffEmoji: Record<string, string> = {
        easy: "🟢",
        medium: "🟡",
        hard: "🔴",
      };

      const desc =
        `\`\`\`\n${SEP}\n` +
        `  REVISION ROULETTE\n` +
        `  ${subject.name.toUpperCase()}\n` +
        `${SEP}\n` +
        `  TOPIC      : ${parsed.topic ?? "Unknown"}\n` +
        `  DIFFICULTY : ${diffEmoji[parsed.difficulty] ?? "⚪"} ${(parsed.difficulty ?? "medium").toUpperCase()}\n` +
        `  CHALLENGE  : ${parsed.challenge ?? "Complete 2 questions"}\n` +
        `  TIME LIMIT : ${parsed.time_minutes ?? 20} MINUTES\n` +
        `${SEP}\n\`\`\`` +
        `**Question:**\n\`\`\`\n${parsed.question ?? "Generate your own on this topic."}\n\`\`\`` +
        `\n💡 **TIP:** ${parsed.tip ?? "Review the mark scheme carefully."}`;

      await interaction.editReply({
        embeds: [
          new EmbedBuilder()
            .setColor(ASTRA_COLOR)
            .setTitle("`[ ROULETTE ]`")
            .setDescription(desc)
            .setFooter({ text: "ASTRA // Start the timer. No excuses." })
            .setTimestamp(),
        ],
      });
    } catch (err) {
      console.error("[revise]", err);
      await interaction.editReply({
        embeds: [errorEmbed("Roulette failed. The AI took a day off. Try again.")],
      });
    }
  },
};
