import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  EmbedBuilder,
} from "discord.js";
import { Command } from "../types/index.js";
import { ASTRA_COLOR, SEP } from "../utils/embeds.js";

export const command: Command = {
  data: new SlashCommandBuilder()
    .setName("help")
    .setDescription("Show all ASTRA commands") as SlashCommandBuilder,

  async execute(interaction: ChatInputCommandInteraction) {
    const desc =
      `\`\`\`\n${SEP}\n` +
      `  ASTRA  //  A-LEVEL STUDY TERMINAL\n` +
      `  Version 1.0  |  Cambridge A-Level\n` +
      `${SEP}\n\n` +
      `  PAPERS\n` +
      `  /paper      Fetch a past paper\n` +
      `  /ms         Fetch a mark scheme\n` +
      `  /markscheme AI mark scheme breakdown\n\n` +
      `  REVISION\n` +
      `  /explain    AI topic explainer\n` +
      `  /revise     Revision roulette\n` +
      `  /resources  Subject resource vault\n` +
      `  /daily      Today's daily question\n\n` +
      `  PRODUCTIVITY\n` +
      `  /focus      Start a focus session\n` +
      `  /profile    View your study profile\n` +
      `  /streak     Check your streak\n` +
      `  /leaderboard Server XP leaderboard\n\n` +
      `  FUN\n` +
      `  /cooked     Am I cooked? diagnosis\n` +
      `  /exams      Upcoming exam countdowns\n\n` +
      `${SEP}\n` +
      `  Tip: use subject aliases — math, phy,\n` +
      `  chem, cs, bio, biz — they all work.\n` +
      `${SEP}\n\`\`\``;

    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(ASTRA_COLOR)
          .setTitle("`[ ASTRA COMMAND TERMINAL ]`")
          .setDescription(desc)
          .setFooter({ text: "ASTRA // Built for A-Level students. By someone who survived them." })
          .setTimestamp(),
      ],
      ephemeral: true, // Help is private so it doesn't spam the channel
    });
  },
};
