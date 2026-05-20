import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import { Command } from "../types/index.js";
import { astraEmbed, errorEmbed, SEP } from "../utils/embeds.js";
import {
  resolveSubject,
  fuzzySubject,
  normalisePaperCode,
  buildPaperUrl,
} from "../utils/papers.js";
import { EmbedBuilder } from "discord.js";
import { ASTRA_COLOR } from "../utils/embeds.js";

export const command: Command = {
  data: new SlashCommandBuilder()
    .setName("ms")
    .setDescription("Fetch a CAIE mark scheme directly")
    .addStringOption(opt =>
      opt.setName("subject")
        .setDescription("Subject code or name")
        .setRequired(true)
    )
    .addStringOption(opt =>
      opt.setName("year")
        .setDescription("Year (e.g. 2023)")
        .setRequired(true)
    )
    .addStringOption(opt =>
      opt.setName("paper")
        .setDescription("Paper number (e.g. p1, p3)")
        .setRequired(true)
    )
    .addStringOption(opt =>
      opt.setName("variant")
        .setDescription("Variant (e.g. 12, 22)")
        .setRequired(true)
    )
    .addStringOption(opt =>
      opt.setName("session")
        .setDescription("Session")
        .setRequired(false)
        .addChoices(
          { name: "May/June (default)", value: "s" },
          { name: "Oct/Nov", value: "w" },
          { name: "Feb/March", value: "m" }
        )
    ) as SlashCommandBuilder,

  async execute(interaction: ChatInputCommandInteraction) {
    const subjectInput = interaction.options.getString("subject", true);
    const year         = interaction.options.getString("year", true);
    const paperInput   = interaction.options.getString("paper", true);
    const variant      = interaction.options.getString("variant", true);
    const session      = interaction.options.getString("session") ?? "s";

    let subject = resolveSubject(subjectInput) ?? fuzzySubject(subjectInput);

    if (!subject) {
      await interaction.reply({
        embeds: [errorEmbed(`Can't find subject: "${subjectInput}"`)],
        ephemeral: true,
      });
      return;
    }

    const paperCode  = normalisePaperCode(paperInput);
    const variantStr = variant.length === 1
      ? `${paperCode.replace("p", "")}${variant}`
      : variant;

    const { msUrl } = buildPaperUrl(subject.code, session, year, paperCode, variantStr);

    const sessionLabel: Record<string, string> = {
      s: "May/June",
      w: "Oct/Nov",
      m: "Feb/March",
    };

    const desc =
      `\`\`\`\n${SEP}\n  MARK SCHEME\n` +
      `  ${subject.code}  ${subject.name.toUpperCase()}\n` +
      `  ${sessionLabel[session] ?? session} ${year}  |  Variant ${variantStr}\n` +
      `${SEP}\n\`\`\`` +
      `\n📋 [Download Mark Scheme](${msUrl})`;

    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(ASTRA_COLOR)
          .setTitle("`[ MARK SCHEME ]`")
          .setDescription(desc)
          .setFooter({ text: "ASTRA // Study smarter, not harder." })
          .setTimestamp(),
      ],
    });
  },
};
