import { SlashCommandBuilder, ChatInputCommandInteraction, Client, Collection } from "discord.js";

// The shape every command file must follow
export interface Command {
  data: SlashCommandBuilder | Omit<SlashCommandBuilder, "addSubcommand" | "addSubcommandGroup">;
  execute: (interaction: ChatInputCommandInteraction) => Promise<void>;
}

// Extended client with a commands collection attached
export interface AstraClient extends Client {
  commands: Collection<string, Command>;
}

// Database row shapes
export interface UserRow {
  id: string;          // Discord user ID
  username: string;
  xp: number;
  level: number;
  streak: number;
  last_active: string; // ISO date string
  joined_at: string;
}

export interface FocusSessionRow {
  id: number;
  user_id: string;
  duration_minutes: number;
  started_at: string;
  ended_at: string | null;
  completed: number; // SQLite boolean (0/1)
}

export interface DailyQuestionRow {
  id: number;
  subject: string;
  question: string;
  answer: string;
  difficulty: "easy" | "medium" | "hard";
  posted_at: string;
}

export interface LeaderboardRow {
  user_id: string;
  username: string;
  xp: number;
  level: number;
  streak: number;
}

// Paper lookup types
export interface PaperInfo {
  subject: string;
  subjectCode: string;
  paperCode: string;
  year: string;
  session: string; // "m" = March, "s" = May/June, "w" = Oct/Nov
  variant: string;
  paperUrl: string;
  markSchemeUrl: string;
  examinerReportUrl: string | null;
}

// XP thresholds per level (simple formula: level * 200)
export function xpForLevel(level: number): number {
  return level * 200;
}

// Calculate level from total XP
export function levelFromXp(xp: number): number {
  return Math.floor(Math.sqrt(xp / 100));
}

// ASTRA rank titles based on level
export function rankTitle(level: number): string {
  if (level >= 50) return "GRANDMASTER";
  if (level >= 35) return "LEGEND";
  if (level >= 25) return "ELITE";
  if (level >= 18) return "SCHOLAR";
  if (level >= 12) return "ANALYST";
  if (level >= 7)  return "APPRENTICE";
  if (level >= 3)  return "CADET";
  return "RECRUIT";
}

// Build a retro XP bar like ████████░░ 81%
export function xpBar(current: number, max: number, width = 10): string {
  const filled = Math.round((current / max) * width);
  const empty  = width - filled;
  const pct    = Math.round((current / max) * 100);
  return `${"█".repeat(filled)}${"░".repeat(empty)} ${pct}%`;
}
