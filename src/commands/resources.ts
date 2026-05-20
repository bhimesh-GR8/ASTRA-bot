import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  EmbedBuilder,
} from "discord.js";
import { Command } from "../types/index.js";
import { errorEmbed, ASTRA_COLOR, SEP } from "../utils/embeds.js";
import { resolveSubject, fuzzySubject } from "../utils/papers.js";

// Curated resource vault — update this as you find better resources
// Each subject maps to a set of links students actually use
const RESOURCES: Record<string, {
  notes: { name: string; url: string }[];
  videos: { name: string; url: string }[];
  tools: { name: string; url: string }[];
}> = {
  "9709": {
    notes: [
      { name: "Physics & Maths Tutor — A-Level Maths",   url: "https://www.physicsandmathstutor.com/a-level-maths/" },
      { name: "Revision Village — 9709 Notes",            url: "https://www.revisionvillage.com" },
      { name: "Save My Exams — CIE A-Level Maths",       url: "https://www.savemyexams.co.uk/a-level/maths/cie/" },
    ],
    videos: [
      { name: "ExamSolutions — Full A-Level Maths",      url: "https://www.examsolutions.net" },
      { name: "3Blue1Brown — Essence of Calculus",       url: "https://www.youtube.com/playlist?list=PLZHQObOWTQDMsr9K-rj53DwVRMYO3t5Yr" },
      { name: "The Organic Chemistry Tutor — Maths",     url: "https://www.youtube.com/@TheOrganicChemistryTutor" },
    ],
    tools: [
      { name: "Desmos — Graphing Calculator",            url: "https://www.desmos.com/calculator" },
      { name: "Wolfram Alpha",                           url: "https://www.wolframalpha.com" },
      { name: "GCE Guide — 9709 Papers",                 url: "https://papers.gceguide.xyz/A%20Levels/9709/" },
    ],
  },
  "9702": {
    notes: [
      { name: "Physics & Maths Tutor — A-Level Physics", url: "https://www.physicsandmathstutor.com/a-level-physics/" },
      { name: "Save My Exams — CIE A-Level Physics",     url: "https://www.savemyexams.co.uk/a-level/physics/cie/" },
      { name: "A Level Physics Online — Notes",          url: "https://www.alevelphysicsonline.com" },
    ],
    videos: [
      { name: "A Level Physics Online — YouTube",        url: "https://www.youtube.com/@alevelphysicsonline" },
      { name: "DrPhysicsA — CIE Physics",                url: "https://www.youtube.com/@DrPhysicsA" },
      { name: "Physics Online — Videos",                 url: "https://www.youtube.com/@physicsonline" },
    ],
    tools: [
      { name: "PhET Simulations",                        url: "https://phet.colorado.edu" },
      { name: "GCE Guide — 9702 Papers",                 url: "https://papers.gceguide.xyz/A%20Levels/9702/" },
    ],
  },
  "9701": {
    notes: [
      { name: "Physics & Maths Tutor — A-Level Chem",   url: "https://www.physicsandmathstutor.com/a-level-chemistry/" },
      { name: "Save My Exams — CIE A-Level Chemistry",  url: "https://www.savemyexams.co.uk/a-level/chemistry/cie/" },
      { name: "Chemguide — A-Level Chemistry",           url: "https://www.chemguide.co.uk" },
    ],
    videos: [
      { name: "Richard Thornley — CIE Chemistry",        url: "https://www.youtube.com/@RichardThornley" },
      { name: "TutorVista Chemistry",                    url: "https://www.youtube.com/@chemistrywithali" },
    ],
    tools: [
      { name: "GCE Guide — 9701 Papers",                 url: "https://papers.gceguide.xyz/A%20Levels/9701/" },
      { name: "NIST Chemistry WebBook",                  url: "https://webbook.nist.gov" },
    ],
  },
  "9700": {
    notes: [
      { name: "Physics & Maths Tutor — A-Level Biology", url: "https://www.physicsandmathstutor.com/a-level-biology/" },
      { name: "Save My Exams — CIE A-Level Biology",    url: "https://www.savemyexams.co.uk/a-level/biology/cie/" },
      { name: "BiologyMad — A-Level Notes",              url: "https://www.biologymad.com" },
    ],
    videos: [
      { name: "Cognito — A-Level Biology",               url: "https://www.youtube.com/@Cognitoedu" },
      { name: "Mr Exham Biology",                        url: "https://www.youtube.com/@MrExhamBiology" },
    ],
    tools: [
      { name: "GCE Guide — 9700 Papers",                 url: "https://papers.gceguide.xyz/A%20Levels/9700/" },
    ],
  },
  "9618": {
    notes: [
      { name: "Physics & Maths Tutor — A-Level CS",     url: "https://www.physicsandmathstutor.com/a-level-computer-science/" },
      { name: "Save My Exams — CIE A-Level CS",         url: "https://www.savemyexams.co.uk/a-level/computer-science/cie/" },
      { name: "Craig'n'Dave — 9618 Revision Notes",     url: "https://craigndave.org" },
    ],
    videos: [
      { name: "Craig'n'Dave — YouTube Channel",         url: "https://www.youtube.com/@craigndave" },
      { name: "CS50 — Harvard Intro to CS",             url: "https://cs50.harvard.edu/x/" },
    ],
    tools: [
      { name: "GCE Guide — 9618 Papers",                url: "https://papers.gceguide.xyz/A%20Levels/9618/" },
      { name: "Replit — Online IDE",                    url: "https://replit.com" },
      { name: "Pseudocode Interpreter",                 url: "https://peterhigginson.co.uk/AQA/" },
    ],
  },
  "9609": {
    notes: [
      { name: "Physics & Maths Tutor — A-Level Business", url: "https://www.physicsandmathstutor.com/a-level-business/" },
      { name: "Save My Exams — CIE A-Level Business",   url: "https://www.savemyexams.co.uk/a-level/business/cie/" },
      { name: "Tutor2u — Business A-Level",             url: "https://www.tutor2u.net/business/reference/a-level" },
    ],
    videos: [
      { name: "Tutor2u Business — YouTube",             url: "https://www.youtube.com/@tutor2ubusiness" },
    ],
    tools: [
      { name: "GCE Guide — 9609 Papers",                url: "https://papers.gceguide.xyz/A%20Levels/9609/" },
    ],
  },
};

// Fallback for subjects without a curated list
const FALLBACK_RESOURCES = {
  notes:  [{ name: "Save My Exams — CIE A-Levels",  url: "https://www.savemyexams.co.uk/a-level/cie/" }],
  videos: [{ name: "Physics & Maths Tutor — Videos", url: "https://www.physicsandmathstutor.com" }],
  tools:  [{ name: "GCE Guide — All Papers",         url: "https://papers.gceguide.xyz/A%20Levels/" }],
};

export const command: Command = {
  data: new SlashCommandBuilder()
    .setName("resources")
    .setDescription("Get curated revision resources for your subject")
    .addStringOption(opt =>
      opt.setName("subject")
        .setDescription("Subject name or code (e.g. chemistry, 9702, cs)")
        .setRequired(true)
    ) as SlashCommandBuilder,

  async execute(interaction: ChatInputCommandInteraction) {
    const subjectInput = interaction.options.getString("subject", true);
    let subject = resolveSubject(subjectInput) ?? fuzzySubject(subjectInput);

    if (!subject) {
      await interaction.reply({
        embeds: [errorEmbed(`Unknown subject: "${subjectInput}"`)],
        ephemeral: true,
      });
      return;
    }

    const res = RESOURCES[subject.code] ?? FALLBACK_RESOURCES;

    // Build a clean formatted list — no markdown tables, just readable lines
    const notesLines   = res.notes.map(r => `  📝 [${r.name}](${r.url})`).join("\n");
    const videoLines   = res.videos.map(r => `  🎬 [${r.name}](${r.url})`).join("\n");
    const toolLines    = res.tools.map(r => `  🔧 [${r.name}](${r.url})`).join("\n");

    const header =
      `\`\`\`\n${SEP}\n` +
      `  RESOURCE VAULT\n` +
      `  ${subject.code}  ${subject.name.toUpperCase()}\n` +
      `${SEP}\n\`\`\``;

    const desc =
      header +
      `**Notes & Revision**\n${notesLines}\n\n` +
      `**Video Resources**\n${videoLines}\n\n` +
      `**Tools**\n${toolLines}`;

    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(ASTRA_COLOR)
          .setTitle("`[ RESOURCE VAULT ]`")
          .setDescription(desc)
          .setFooter({ text: "ASTRA // Use the resources. Don't just bookmark them." })
          .setTimestamp(),
      ],
    });
  },
};
