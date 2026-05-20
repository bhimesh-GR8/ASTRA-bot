import { EmbedBuilder } from "discord.js";

// ASTRA's brand color — terminal green
export const ASTRA_COLOR = 0x00ff88 as const;
export const SEP = "━━━━━━━━━━━━━━━━━━━━━━━━━";

// The standard ASTRA embed — all commands should run through this
export function astraEmbed(title: string, description: string): EmbedBuilder {
  return new EmbedBuilder()
    .setColor(ASTRA_COLOR)
    .setTitle(`\`${title}\``)
    .setDescription(description)
    .setFooter({ text: "ASTRA // A-Level Study Terminal" })
    .setTimestamp();
}

// For error messages — still retro but clearly an error
export function errorEmbed(message: string): EmbedBuilder {
  return new EmbedBuilder()
    .setColor(0xff4444)
    .setTitle("`[ ERROR ]`")
    .setDescription(`\`\`\`\n⚠ ${message}\n\`\`\``)
    .setFooter({ text: "ASTRA // Something broke. Probably your fault." })
    .setTimestamp();
}

// For success confirmations
export function successEmbed(message: string): EmbedBuilder {
  return new EmbedBuilder()
    .setColor(ASTRA_COLOR)
    .setTitle("`[ OK ]`")
    .setDescription(`\`\`\`\n✓ ${message}\n\`\`\``)
    .setFooter({ text: "ASTRA // Locked in." })
    .setTimestamp();
}

// For loading / thinking states
export function loadingEmbed(message = "Processing..."): EmbedBuilder {
  return new EmbedBuilder()
    .setColor(0x00aaff)
    .setTitle("`[ ASTRA ]`")
    .setDescription(`\`\`\`\n> ${message}\n\`\`\``)
    .setTimestamp();
}

// Format a paper result embed
export function paperEmbed(
  subjectCode: string,
  subjectName: string,
  session: string,
  year: string,
  variant: string,
  paperUrl: string,
  msUrl: string,
  erUrl: string | null
): EmbedBuilder {
  const sessionFull = sessionLabel(session);

  let desc = `\`\`\`\n`;
  desc += `${SEP}\n`;
  desc += `  ${subjectCode}  ${subjectName.toUpperCase()}\n`;
  desc += `  ${sessionFull} ${year}  |  Variant ${variant}\n`;
  desc += `${SEP}\n\`\`\``;
  desc += `\n📄 [Paper PDF](${paperUrl})\n`;
  desc += `📋 [Mark Scheme](${msUrl})\n`;
  if (erUrl) desc += `📊 [Examiner Report](${erUrl})\n`;

  return new EmbedBuilder()
    .setColor(ASTRA_COLOR)
    .setTitle("`[ PAPER FOUND ]`")
    .setDescription(desc)
    .setFooter({ text: "ASTRA // Source: CAIE Paper Archive" })
    .setTimestamp();
}

function sessionLabel(s: string): string {
  const map: Record<string, string> = {
    s: "May/June",
    w: "Oct/Nov",
    m: "February/March",
  };
  return map[s.toLowerCase()] ?? s;
}
