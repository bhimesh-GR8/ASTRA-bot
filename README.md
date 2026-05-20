# ASTRA
### A-Level Study Terminal — Discord Bot

```
━━━━━━━━━━━━━━━━━━━━━━━━━
  ASTRA  //  ONLINE
  Cambridge A-Level Bot
━━━━━━━━━━━━━━━━━━━━━━━━━
```

A retro terminal-style Discord bot built specifically for Cambridge International A-Level students. Helps you find past papers, understand mark schemes, track study sessions, and stay sane before exams.

---

## Features

| Command | What it does |
|---|---|
| `/paper` | Fetch a CAIE past paper PDF |
| `/ms` | Fetch a mark scheme directly |
| `/markscheme` | AI-powered mark scheme breakdown (supports image uploads) |
| `/explain` | AI explanation of any A-Level topic |
| `/revise` | Revision roulette — random topic + challenge |
| `/focus` | Start a timed focus session and earn XP |
| `/profile` | View your study profile (XP, level, streak) |
| `/streak` | Check your current study streak |
| `/leaderboard` | Server XP leaderboard |
| `/cooked` | Find out if you're cooked for your exam |
| `/exams` | Upcoming exam dates with countdowns |
| `/resources` | Curated revision resources per subject |
| `/daily` | View and answer today's daily question |
| `/help` | Full command list |

---

## Setup

### Prerequisites

- Node.js 18 or higher
- A Discord bot application (created at https://discord.com/developers/applications)
- An OpenAI API key (https://platform.openai.com)

### 1. Clone and install

```bash
git clone <your-repo-url>
cd astra
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Open `.env` and fill in:

```
DISCORD_TOKEN=        # Bot token from Discord Developer Portal
DISCORD_CLIENT_ID=    # Application ID from Discord Developer Portal
OPENAI_API_KEY=       # Your OpenAI API key
DATABASE_PATH=./data/astra.db
DAILY_QUESTION_CHANNEL_ID=  # Channel ID where daily questions post
```

### 3. Deploy slash commands

This registers all commands with Discord's API. Run this once, and again whenever you add or change commands.

```bash
npm run deploy
```

> Global commands can take up to 1 hour to show up in Discord.  
> For instant testing, use guild-scoped commands (see notes below).

### 4. Start the bot

```bash
# Development (ts-node, no build step)
npm run dev

# Production (compile first, then run)
npm run build
npm start
```

---

## Discord Bot Setup

1. Go to https://discord.com/developers/applications
2. Click **New Application** → name it "ASTRA"
3. Go to **Bot** → click **Add Bot**
4. Under **Privileged Gateway Intents**, enable:
   - Server Members Intent (needed for leaderboard usernames)
   - Message Content Intent (if you want message-based features later)
5. Copy the **Token** → paste into `DISCORD_TOKEN` in `.env`
6. Go to **OAuth2 → URL Generator**
7. Select scopes: `bot`, `applications.commands`
8. Select permissions: `Send Messages`, `Embed Links`, `Attach Files`, `Read Message History`
9. Copy the generated URL and use it to invite ASTRA to your server

---

## Supported Subjects

ASTRA recognises subject codes and common aliases:

| Subject | Code | Aliases |
|---|---|---|
| Mathematics | 9709 | math, maths, mathematics |
| Further Mathematics | 9231 | further math |
| Physics | 9702 | phy, phys, physics |
| Chemistry | 9701 | chem, chemistry |
| Biology | 9700 | bio, biology |
| Computer Science | 9618 | cs, comp sci |
| Business | 9609 | biz, business |
| Economics | 9708 | eco, econ, economics |
| Psychology | 9990 | psych, psychology |
| English Language | 9093 | english, eng lang |
| English Literature | 9695 | eng lit |
| Accounting | 9706 | acc, accounting |
| Sociology | 9699 | soc, sociology |

Typo tolerance is built in — "physhics" or "chemisty" will still resolve correctly.

---

## XP & Levelling System

Students earn XP by:
- Completing focus sessions (10 XP per minute, max 600 per session)
- Answering daily questions correctly (+50 XP)

XP formula: `level = floor(sqrt(xp / 100))`

Rank titles by level:

| Level | Rank |
|---|---|
| 0–2 | RECRUIT |
| 3–6 | CADET |
| 7–11 | APPRENTICE |
| 12–17 | ANALYST |
| 18–24 | SCHOLAR |
| 25–34 | ELITE |
| 35–49 | LEGEND |
| 50+ | GRANDMASTER |

---

## Paper URL System

Papers are fetched from the GCE Guide paper archive. The URL format is:

```
https://papers.gceguide.xyz/A%20Levels/{subjectCode}/{year}/{subjectCode}_{session}{yr}_{type}_{variant}.pdf
```

Where:
- `session` = `s` (May/June), `w` (Oct/Nov), `m` (Feb/March)
- `type` = `qp` (question paper), `ms` (mark scheme), `er` (examiner report)
- `yr` = last two digits of year (e.g. `23` for 2023)

Example: `9709_s23_qp_12.pdf` = Mathematics, May/June 2023, Paper 1 Variant 2

---

## Adding New Commands

1. Create a new file in `src/commands/yourcommand.ts`
2. Follow this template:

```typescript
import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import { Command } from "../types/index.js";

export const command: Command = {
  data: new SlashCommandBuilder()
    .setName("yourcommand")
    .setDescription("What it does"),

  async execute(interaction: ChatInputCommandInteraction) {
    await interaction.reply("Hello from ASTRA!");
  },
};
```

3. Run `npm run deploy` to register the new command with Discord
4. Restart the bot — it auto-loads all files in `src/commands/`

---

## Updating Exam Dates

Exam dates are seeded from `src/database/index.ts` in the `seedExamDates()` function.

Update the `exams` array at the start of each exam season with the actual CAIE timetable:

```typescript
const exams = [
  ["9709", "Mathematics", "P1", "2026-05-07"],
  // ...
];
```

Then either:
- Delete `data/astra.db` and restart (easiest)
- Or add a migration to update the dates programmatically

---

## Project Structure

```
astra/
├── src/
│   ├── commands/       # One file per slash command
│   │   ├── paper.ts
│   │   ├── ms.ts
│   │   ├── explain.ts
│   │   ├── markscheme.ts
│   │   ├── focus.ts
│   │   ├── profile.ts
│   │   ├── streak.ts
│   │   ├── revise.ts
│   │   ├── cooked.ts
│   │   ├── exams.ts
│   │   ├── resources.ts
│   │   ├── leaderboard.ts
│   │   ├── daily.ts
│   │   └── help.ts
│   ├── events/
│   │   ├── ready.ts          # Bot startup
│   │   ├── interactionCreate.ts  # Command router
│   │   └── dailyQuestion.ts  # Cron job for daily questions
│   ├── utils/
│   │   ├── embeds.ts         # Retro embed helpers
│   │   ├── papers.ts         # Subject resolution + URL builder
│   │   └── openai.ts         # OpenAI API wrapper
│   ├── database/
│   │   └── index.ts          # SQLite schema + query helpers
│   ├── types/
│   │   └── index.ts          # TypeScript types + XP math
│   ├── deploy-commands.ts    # Slash command registration script
│   └── index.ts              # Main entry point
├── data/
│   └── astra.db              # SQLite database (auto-created)
├── .env.example
├── package.json
├── tsconfig.json
└── README.md
```

---

## Notes

- The bot uses `gpt-4o-mini` for most AI features (fast, cheap) and `gpt-4o` only for image analysis in `/markscheme`
- Paper URLs are built dynamically from the GCE Guide archive — links can break if papers are moved
- Focus sessions use in-memory timers, so they reset if the bot restarts
- SQLite is zero-config — no database server needed. For larger servers, swap to Supabase (the database helper functions are isolated in `src/database/index.ts` to make this easy)

---

## Guild-Scoped Commands (for faster testing)

Global commands take up to 1 hour to propagate. To get instant registration during development, change the deploy script to use `Routes.applicationGuildCommands(clientId, guildId)` instead of `Routes.applicationCommands(clientId)`, and add your test server ID to `.env`.
