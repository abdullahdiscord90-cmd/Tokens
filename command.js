import {
  SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits,
  ActionRowBuilder, ButtonBuilder, ButtonStyle
} from "discord.js";

export const RULES = [
  "Be respectful — no insults, hate speech, or harassment.",
  "No spam, mass mentions, or self-promotion without permission.",
  "No NSFW, gore, or illegal content.",
  "Keep channels on-topic and use the right channel.",
  "No doxxing or sharing private info of others.",
  "No scams, phishing links, or malware.",
  "Follow Discord's Terms of Service and Community Guidelines.",
  "Staff decisions are final — open a ticket to appeal."
];

export function rulesEmbed(guild) {
  return new EmbedBuilder()
    .setTitle(`📜 ${guild.name} — Server Rules`)
    .setDescription(RULES.map((r, i) => `**${i + 1}.** ${r}`).join("\n\n"))
    .setColor(0x5865f2)
    .setFooter({ text: "Click Accept below to get access." })
    .setTimestamp();
}

export const acceptRow = new ActionRowBuilder().addComponents(
  new ButtonBuilder().setCustomId("accept_rules").setLabel("✅ I Accept").setStyle(ButtonStyle.Success)
);

// ---------- COMMAND LIST ----------
export const commands = [
  {
    data: new SlashCommandBuilder()
      .setName("rules")
      .setDescription("Post the server rules panel")
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
    async run(i) {
      await i.channel.send({ embeds: [rulesEmbed(i.guild)], components: [acceptRow] });
      await i.reply({ content: "Rules posted ✅", ephemeral: true });
    }
  },
  {
    data: new SlashCommandBuilder()
      .setName("rule")
      .setDescription("Show a single rule")
      .addIntegerOption(o =>
        o.setName("number").setDescription("Rule number").setRequired(true)
         .setMinValue(1).setMaxValue(RULES.length)),
    async run(i) {
      const n = i.options.getInteger("number");
      await i.reply({
        embeds: [new EmbedBuilder().setTitle(`Rule #${n}`).setDescription(RULES[n - 1]).setColor(0x5865f2)]
      });
    }
  },
  {
    data: new SlashCommandBuilder()
      .setName("warn")
      .setDescription("Warn a member for breaking a rule")
      .addUserOption(o => o.setName("user").setDescription("Member").setRequired(true))
      .addStringOption(o => o.setName("reason").setDescription("Reason").setRequired(true))
      .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
    async run(i) {
      const user = i.options.getUser("user");
      const reason = i.options.getString("reason");
      await user.send(`⚠️ You were warned in **${i.guild.name}**: ${reason}`).catch(() => {});
      await i.reply(`⚠️ ${user} has been warned — **${reason}**`);
    }
  },
  {
    data: new SlashCommandBuilder()
      .setName("purge")
      .setDescription("Bulk delete messages (1-100)")
      .addIntegerOption(o =>
        o.setName("amount").setDescription("How many").setRequired(true).setMinValue(1).setMaxValue(100))
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
    async run(i) {
      const amount = i.options.getInteger("amount");
      const deleted = await i.channel.bulkDelete(amount, true);
      await i.reply({ content: `🧹 Deleted ${deleted.size} messages.`, ephemeral: true });
    }
  },
  {
    data: new SlashCommandBuilder().setName("ping").setDescription("Check bot latency"),
    async run(i) {
      await i.reply(`🏓 Pong! \`${Math.round(i.client.ws.ping)}ms\``);
    }
  },
  {
    data: new SlashCommandBuilder().setName("help").setDescription("List all commands"),
    async run(i) {
      const list = commands.map(c => `\`/${c.data.name}\` — ${c.data.description}`).join("\n");
      await i.reply({
        embeds: [new EmbedBuilder().setTitle("🤖 Commands").setDescription(list).setColor(0x5865f2)],
        ephemeral: true
      });
    }
  }
];
