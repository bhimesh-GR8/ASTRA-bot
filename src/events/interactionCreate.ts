import { Interaction, EmbedBuilder } from "discord.js";
import { AstraClient } from "../types/index.js";

export function registerInteractionEvent(client: AstraClient): void {
  client.on("interactionCreate", async (interaction: Interaction) => {
    // Only handle slash commands — other interaction types are handled inline
    if (!interaction.isChatInputCommand()) return;

    const command = client.commands.get(interaction.commandName);

    if (!command) {
      console.warn(`[warn] Unknown command: ${interaction.commandName}`);
      return;
    }

    try {
      await command.execute(interaction);
    } catch (error) {
      console.error(`[error] Command /${interaction.commandName} failed:`, error);

      const errorEmbed = new EmbedBuilder()
        .setColor(0xff4444)
        .setTitle("`[ ERROR ]`")
        .setDescription(
          "```\n" +
          "⚠ Something went wrong.\n" +
          "The command crashed. Classic.\n" +
          "Try again in a moment.\n" +
          "```"
        )
        .setFooter({ text: "ASTRA // Error logged. Probably not your fault." })
        .setTimestamp();

      // Handle both initial replies and deferred replies
      if (interaction.replied || interaction.deferred) {
        await interaction.followUp({ embeds: [errorEmbed], ephemeral: true }).catch(() => {});
      } else {
        await interaction.reply({ embeds: [errorEmbed], ephemeral: true }).catch(() => {});
      }
    }
  });
}
