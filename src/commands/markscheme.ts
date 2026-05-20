import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  EmbedBuilder,
} from "discord.js";
import { Command } from "../types/index.js";
import { errorEmbed, ASTRA_COLOR, SEP } from "../utils/embeds.js";
import { ask, analyzeImage } from "../utils/openai.js";

export const command: Command = {
  data: new SlashCommandBuilder()
    .setName("markscheme")
    .setDescription("AI-powered mark scheme breakdown — upload an image or type your question")
    .addStringOption(opt =>
      opt.setName("question")
        .setDescription("Type the question or mark scheme here (optional if uploading image)")
        .setRequired(false)
    )
    .addAttachmentOption(opt =>
      opt.setName("image")
        .setDescription("Upload a screenshot of the question or mark scheme")
        .setRequired(false)
    )
    .addStringOption(opt =>
      opt.setName("mode")
        .setDescription("Analysis depth")
        .setRequired(false)
        .addChoices(
          { name: "Standard", value: "standard" },
          { name: "Detailed — full breakdown", value: "detailed" },
          { name: "Examiner — mark allocation focus", value: "examiner" }
        )
    ) as SlashCommandBuilder,

  async execute(interaction: ChatInputCommandInteraction) {
    const questionText = interaction.options.getString("question");
    const attachment   = interaction.options.getAttachment("image");
    const mode         = interaction.options.getString("mode") ?? "standard";

    // Need at least one input
    if (!questionText && !attachment) {
      await interaction.reply({
        embeds: [errorEmbed("Please provide a question (text) or upload an image.")],
        ephemeral: true,
      });
      return;
    }

    await interaction.deferReply();

    try {
      let analysisText: string;

      if (attachment) {
        // Vision path — image uploaded
        const isImage = attachment.contentType?.startsWith("image/");
        if (!isImage) {
          await interaction.editReply({
            embeds: [errorEmbed("That doesn't look like an image. Please upload a PNG, JPG, or WEBP file.")],
          });
          return;
        }

        const context = questionText
          ? `Additional context from student: ${questionText}`
          : undefined;

        analysisText = await analyzeImage(attachment.url, context);
      } else {
        // Text-only path
        const modeInstructions: Record<string, string> = {
          standard: "Provide a clear mark scheme breakdown with the key marking points.",
          detailed: "Provide an extremely detailed breakdown, explaining every single marking point and how examiners award each mark. Include partial-credit rules.",
          examiner: "Respond as a CAIE examiner. List each mark (M1, A1, B1) with exact conditions for awarding it. Flag common examiner notes.",
        };

        const systemPrompt = `
You are ASTRA, a CAIE A-Level exam expert.
${modeInstructions[mode] ?? modeInstructions.standard}
Format your response as:
- First line: topic/subject guess (e.g. "Topic: Pure Mathematics — Integration")
- Mark breakdown: list each mark type and what earns it
- Common mistakes: 1-2 frequent errors
- Final line: "EXAM TIP: [one critical tip]"
Plain text only. Max 300 words.
        `.trim();

        analysisText = await ask(
          `Analyse this question/mark scheme and break down the marking:\n\n${questionText}`,
          systemPrompt
        );
      }

      const modeLabel: Record<string, string> = {
        standard: "STANDARD",
        detailed: "DETAILED",
        examiner: "EXAMINER",
      };

      const desc =
        `\`\`\`\n${SEP}\n` +
        `  MARK SCHEME BREAKDOWN\n` +
        `  MODE: ${modeLabel[mode] ?? "STANDARD"}\n` +
        `${SEP}\n\`\`\`` +
        `\`\`\`\n${analysisText}\n\`\`\``;

      const embed = new EmbedBuilder()
        .setColor(ASTRA_COLOR)
        .setTitle("`[ MARK SCHEME ANALYSIS ]`")
        .setDescription(desc)
        .setFooter({ text: "ASTRA // AI-powered. Always cross-check with official mark schemes." })
        .setTimestamp();

      // If there was an image, show it as a thumbnail so they know it was processed
      if (attachment) {
        embed.setThumbnail(attachment.url);
      }

      await interaction.editReply({ embeds: [embed] });
    } catch (err) {
      console.error("[markscheme]", err);
      await interaction.editReply({
        embeds: [errorEmbed("Failed to analyse. The AI might be having a moment. Try again.")],
      });
    }
  },
};
