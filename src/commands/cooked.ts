import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuInteraction,
  ComponentType,
} from "discord.js";
import { Command } from "../types/index.js";
import { errorEmbed, ASTRA_COLOR, SEP } from "../utils/embeds.js";
import { resolveSubject, fuzzySubject } from "../utils/papers.js";
import { cookedEval } from "../utils/openai.js";

export const command: Command = {
  data: new SlashCommandBuilder()
    .setName("cooked")
    .setDescription("Find out if you are cooked for your exam")
    .addStringOption(opt =>
      opt.setName("subject")
        .setDescription("Which subject are you worried about?")
        .setRequired(true)
    )
    .addStringOption(opt =>
      opt.setName("papers_done")
        .setDescription("How many past papers have you completed?")
        .setRequired(false)
    ) as SlashCommandBuilder,

  async execute(interaction: ChatInputCommandInteraction) {
    const subjectInput = interaction.options.getString("subject", true);
    const papersDone   = interaction.options.getString("papers_done") ?? "unknown";

    let subject = resolveSubject(subjectInput) ?? fuzzySubject(subjectInput);

    if (!subject) {
      await interaction.reply({
        embeds: [errorEmbed(`Can't find "${subjectInput}". It's one exam bot, not a miracle worker.`)],
        ephemeral: true,
      });
      return;
    }

    // Ask for prep level + confidence via dropdowns — more fun than text inputs
    const prepMenu = new StringSelectMenuBuilder()
      .setCustomId("cooked_prep")
      .setPlaceholder("How prepared are you honestly?")
      .addOptions([
        { label: "I know everything", value: "fully prepared", emoji: "😎" },
        { label: "Mostly okay", value: "mostly prepared", emoji: "🙂" },
        { label: "Some gaps but fine", value: "partially prepared", emoji: "😬" },
        { label: "I started yesterday", value: "barely started", emoji: "😰" },
        { label: "I have not opened a book", value: "not started at all", emoji: "💀" },
      ]);

    const confidenceMenu = new StringSelectMenuBuilder()
      .setCustomId("cooked_confidence")
      .setPlaceholder("How confident do you feel?")
      .addOptions([
        { label: "Very confident — I'll ace it", value: "very confident" },
        { label: "Fairly confident", value: "fairly confident" },
        { label: "Nervous but okay", value: "nervous" },
        { label: "Genuinely scared", value: "scared" },
        { label: "I am in actual crisis", value: "panicking" },
      ]);

    const row1 = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(prepMenu);
    const row2 = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(confidenceMenu);

    const questionDesc =
      `\`\`\`\n${SEP}\n` +
      `  AM I COOKED?\n` +
      `  SUBJECT: ${subject.name.toUpperCase()}\n` +
      `${SEP}\n` +
      `  Answer the questions below for your diagnosis.\n` +
      `\`\`\``;

    const msg = await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(ASTRA_COLOR)
          .setTitle("`[ ASTRA DIAGNOSIS ]`")
          .setDescription(questionDesc)
          .setFooter({ text: "ASTRA // Be honest. I can't help if you lie." })
      ],
      components: [row1, row2],
      fetchReply: true,
    });

    // Collect both select menu responses
    const collected: Record<string, string> = {};

    const collector = msg.createMessageComponentCollector({
      componentType: ComponentType.StringSelect,
      filter: (i) => i.user.id === interaction.user.id,
      time: 60_000,
    });

    collector.on("collect", async (i: StringSelectMenuInteraction) => {
      collected[i.customId] = i.values[0];
      await i.deferUpdate();

      if (collected["cooked_prep"] && collected["cooked_confidence"]) {
        collector.stop("done");
      }
    });

    collector.on("end", async (_, reason) => {
      const prep       = collected["cooked_prep"] ?? "unknown";
      const confidence = collected["cooked_confidence"] ?? "unknown";

      // Disable menus
      prepMenu.setDisabled(true);
      confidenceMenu.setDisabled(true);
      await msg.edit({ components: [row1, row2] }).catch(() => {});

      if (reason !== "done") {
        await interaction.followUp({
          embeds: [errorEmbed("Timed out. Answer faster next time — you're running out of time as it is.")],
          ephemeral: true,
        });
        return;
      }

      try {
        const evaluation = await cookedEval(subject!.name, prep, papersDone, confidence);

        // Colour based on how cooked they are
        const colors: Record<string, number> = {
          "fully prepared":   0x00ff88,
          "mostly prepared":  0x88ff00,
          "partially prepared": 0xffaa00,
          "barely started":   0xff6600,
          "not started at all": 0xff2200,
        };
        const embedColor = colors[prep] ?? ASTRA_COLOR;

        const resultDesc =
          `\`\`\`\n${SEP}\n` +
          `  DIAGNOSIS: ${subject!.name.toUpperCase()}\n` +
          `  PREP     : ${prep.toUpperCase()}\n` +
          `  VIBE     : ${confidence.toUpperCase()}\n` +
          `${SEP}\n\`\`\`` +
          `\`\`\`\n${evaluation}\n\`\`\``;

        await interaction.followUp({
          embeds: [
            new EmbedBuilder()
              .setColor(embedColor)
              .setTitle("`[ VERDICT ]`")
              .setDescription(resultDesc)
              .setFooter({ text: "ASTRA // Tough love. You'll thank me later." })
              .setTimestamp(),
          ],
        });
      } catch (err) {
        await interaction.followUp({
          embeds: [errorEmbed("AI verdict failed. You're probably cooked regardless.")],
        });
      }
    });
  },
};
