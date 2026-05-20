import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  EmbedBuilder,
} from "discord.js";
import { Command } from "../types/index.js";
import { astraEmbed, errorEmbed, loadingEmbed, ASTRA_COLOR, SEP } from "../utils/embeds.js";
import { ask } from "../utils/openai.js";

type ExplainMode = "standard" | "beginner" | "examiner" | "meme";

const MODE_PROMPTS: Record<ExplainMode, string> = {
  standard:
    "Explain this A-Level topic clearly and concisely. Include a step-by-step example and common exam mistakes.",
  beginner:
    "Explain this A-Level topic as simply as possible. Use an analogy. Assume the student knows nothing about it. Keep it friendly and encouraging.",
  examiner:
    "Explain this topic from the examiner's perspective. Focus on exactly what marks are awarded for, precise terminology required, and what loses marks. Be clinical and precise.",
  meme:
    "Explain this topic in a funny way using pop culture references and memes. Still be accurate but make it entertaining. A-Level students are stressed, make them laugh while learning.",
};

export const command: Command = {
  data: new SlashCommandBuilder()
    .setName("explain")
    .setDescription("Get an AI explanation of any A-Level topic")
    .addStringOption(opt =>
      opt.setName("topic")
        .setDescription("Topic to explain (e.g. integration by parts, cell division, osmosis)")
        .setRequired(true)
    )
    .addStringOption(opt =>
      opt.setName("mode")
        .setDescription("Explanation style (default: standard)")
        .setRequired(false)
        .addChoices(
          { name: "Standard", value: "standard" },
          { name: "Beginner — ELI5 mode", value: "beginner" },
          { name: "Examiner — mark-focused", value: "examiner" },
          { name: "Meme — chaotic but accurate", value: "meme" }
        )
    ) as SlashCommandBuilder,

  async execute(interaction: ChatInputCommandInteraction) {
    const topic = interaction.options.getString("topic", true);
    const mode  = (interaction.options.getString("mode") ?? "standard") as ExplainMode;

    await interaction.deferReply();

    const modeLabel: Record<ExplainMode, string> = {
      standard: "STANDARD",
      beginner: "BEGINNER MODE",
      examiner: "EXAMINER MODE",
      meme:     "MEME MODE",
    };

    try {
      const systemPrompt = `
You are ASTRA, a Cambridge A-Level study AI.
${MODE_PROMPTS[mode]}
Format:
- Plain text only (no markdown, no asterisks)
- Use numbered steps for multi-step explanations
- End with a single line: "TIP: [one exam tip]"
- Max 350 words
      `.trim();

      const explanation = await ask(
        `Explain this A-Level topic: ${topic}`,
        systemPrompt
      );

      const desc =
        `\`\`\`\n${SEP}\n` +
        `  TOPIC: ${topic.toUpperCase()}\n` +
        `  MODE:  ${modeLabel[mode]}\n` +
        `${SEP}\n\`\`\`` +
        `\`\`\`\n${explanation}\n\`\`\``;

      await interaction.editReply({
        embeds: [
          new EmbedBuilder()
            .setColor(ASTRA_COLOR)
            .setTitle("`[ ASTRA EXPLAIN ]`")
            .setDescription(desc)
            .setFooter({ text: "ASTRA // AI explanations — always verify with your syllabus." })
            .setTimestamp(),
        ],
      });
    } catch (err) {
      await interaction.editReply({
        embeds: [errorEmbed("Couldn't generate explanation. Check your API key or try again.")],
      });
    }
  },
};
