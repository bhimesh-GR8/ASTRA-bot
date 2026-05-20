import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import { Command } from "../types/index.js";
import { paperEmbed, errorEmbed } from "../utils/embeds.js";
import {
  resolveSubject,
  fuzzySubject,
  normalisePaperCode,
  buildPaperUrl,
} from "../utils/papers.js";

export const command: Command = {
  data: new SlashCommandBuilder()
    .setName("paper")
    .setDescription("Fetch a CAIE A-Level past paper")
    .addStringOption(opt =>
      opt.setName("subject")
        .setDescription("Subject code or name (e.g. 9709, math, chemistry)")
        .setRequired(true)
    )
    .addStringOption(opt =>
      opt.setName("year")
        .setDescription("Year (e.g. 2023)")
        .setRequired(true)
    )
    .addStringOption(opt =>
      opt.setName("paper")
        .setDescription("Paper number (e.g. p1, p2, p3)")
        .setRequired(true)
    )
    .addStringOption(opt =>
      opt.setName("variant")
        .setDescription("Variant number (e.g. 12, 22, 32)")
        .setRequired(true)
    )
    .addStringOption(opt =>
      opt.setName("session")
        .setDescription("Exam session")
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

    // Try exact match first, then fuzzy
    let subject = resolveSubject(subjectInput);
    if (!subject) subject = fuzzySubject(subjectInput);

    if (!subject) {
      await interaction.reply({
        embeds: [errorEmbed(`Unknown subject: "${subjectInput}"\nTry: math, phy, chem, cs, bio, 9709, etc.`)],
        ephemeral: true,
      });
      return;
    }

    const paperCode = normalisePaperCode(paperInput);

    // Build the variant string — students pass "12" or just "2"
    const variantStr = variant.length === 1
      ? `${paperCode.replace("p", "")}${variant}` // "p1" + "2" → "12"
      : variant;

    const urls = buildPaperUrl(
      subject.code,
      session,
      year,
      paperCode,
      variantStr
    );

    await interaction.reply({
      embeds: [
        paperEmbed(
          subject.code,
          subject.name,
          session,
          year,
          variantStr,
          urls.paperUrl,
          urls.msUrl,
          urls.erUrl
        ),
      ],
    });
  },
};
