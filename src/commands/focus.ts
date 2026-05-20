import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  EmbedBuilder,
} from "discord.js";
import { Command } from "../types/index.js";
import { errorEmbed, ASTRA_COLOR, SEP } from "../utils/embeds.js";
import {
  getOrCreateUser,
  addXp,
  updateStreak,
  startFocusSession,
  completeFocusSession,
} from "../database/index.js";
import { xpBar, rankTitle, levelFromXp } from "../types/index.js";

// Track active sessions in memory — maps userId → { sessionId, endTime, timer }
const activeSessions = new Map<string, {
  sessionId: number;
  durationMinutes: number;
  endsAt: Date;
  timer: NodeJS.Timeout;
}>();

export const command: Command = {
  data: new SlashCommandBuilder()
    .setName("focus")
    .setDescription("Start a focus session and earn XP when it's done")
    .addIntegerOption(opt =>
      opt.setName("minutes")
        .setDescription("Session length in minutes (5–180)")
        .setRequired(true)
        .setMinValue(5)
        .setMaxValue(180)
    )
    .addStringOption(opt =>
      opt.setName("subject")
        .setDescription("What are you studying? (optional — for flavour)")
        .setRequired(false)
    ) as SlashCommandBuilder,

  async execute(interaction: ChatInputCommandInteraction) {
    const minutes = interaction.options.getInteger("minutes", true);
    const subject = interaction.options.getString("subject") ?? null;
    const user    = interaction.user;

    // Prevent stacking sessions
    if (activeSessions.has(user.id)) {
      const existing = activeSessions.get(user.id)!;
      const remaining = Math.ceil((existing.endsAt.getTime() - Date.now()) / 60_000);

      await interaction.reply({
        embeds: [
          errorEmbed(
            `You already have a session running.\n` +
            `Time remaining: ${remaining} min\n` +
            `Finish it first. No multitasking.`
          ),
        ],
        ephemeral: true,
      });
      return;
    }

    getOrCreateUser(user.id, user.username);

    const sessionId = startFocusSession(user.id, minutes);
    const endsAt    = new Date(Date.now() + minutes * 60_000);

    // XP reward = base 10 per minute, capped for diminishing returns
    const xpReward = Math.min(minutes * 10, 600);

    // Fire-and-forget timer — completes session when time is up
    const timer = setTimeout(async () => {
      activeSessions.delete(user.id);
      completeFocusSession(sessionId);

      const { newXp, newLevel, leveledUp } = addXp(user.id, xpReward);
      const newStreak = updateStreak(user.id);

      let completionDesc =
        `\`\`\`\n${SEP}\n` +
        `  SESSION COMPLETE\n` +
        `${SEP}\n` +
        `  DURATION : ${minutes} MINUTES\n` +
        `  XP EARNED: +${xpReward} XP\n` +
        `  STREAK   : ${newStreak} DAY${newStreak !== 1 ? "S" : ""}\n`;

      if (leveledUp) {
        completionDesc += `  LEVEL UP  : → ${newLevel} [${rankTitle(newLevel)}]\n`;
      }

      completionDesc += `${SEP}\n\`\`\``;

      try {
        await interaction.followUp({
          content: `<@${user.id}>`,
          embeds: [
            new EmbedBuilder()
              .setColor(leveledUp ? 0xffd700 : ASTRA_COLOR)
              .setTitle(leveledUp ? "`[ LEVEL UP // SESSION COMPLETE ]`" : "`[ SESSION COMPLETE ]`")
              .setDescription(completionDesc)
              .setFooter({ text: "ASTRA // Rest for 5 mins. You earned it." })
              .setTimestamp(),
          ],
        });
      } catch {
        // Can't follow up to old interactions — that's fine
      }
    }, minutes * 60_000);

    activeSessions.set(user.id, { sessionId, durationMinutes: minutes, endsAt, timer });

    const subjectLine = subject ? `  SUBJECT  : ${subject.toUpperCase()}\n` : "";

    const desc =
      `\`\`\`\n${SEP}\n` +
      `  FOCUS SESSION STARTED\n` +
      `${SEP}\n` +
      `  DURATION : ${minutes} MINUTES\n` +
      subjectLine +
      `  XP REWARD: +${xpReward} XP on completion\n` +
      `  ENDS AT  : ${endsAt.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}\n` +
      `${SEP}\n` +
      `  Put the phone down. Go.\n` +
      `\`\`\``;

    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(ASTRA_COLOR)
          .setTitle("`[ LOCKED IN ]`")
          .setDescription(desc)
          .setFooter({ text: "ASTRA // I'll ping you when it's done." })
          .setTimestamp(),
      ],
    });
  },
};
