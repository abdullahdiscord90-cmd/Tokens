import {
  Client, GatewayIntentBits, Events, EmbedBuilder,
  ActionRowBuilder, ButtonBuilder, ButtonStyle,
  PermissionFlagsBits, REST, Routes, SlashCommandBuilder
} from "discord.js";

// ---------- CONFIG ----------
const TOKEN = process.env.DISCORD_TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;                 // Application ID
const GUILD_ID = process.env.GUILD_ID;                   // optional: instant commands
const VERIFIED_ROLE_ID = process.env.VERIFIED_ROLE_ID;   // role given on accept

// ---------- RULES ----------
const RULES = [
  "Be respectful — no insults, hate speech, or harassment.",
  "No spam, mass mentions, or self-promotion without permission.",
  "No NSFW, gore, or illegal content.",
  "Keep channels on-topic and use the right channel.",
  "No doxxing or sharing private info of others.",
  "No scams, phishing links, or malware.",
  "Follow Discord's Terms of Service and Community Guidelines.",
  "Staff decisions are final — open a ticket to appeal."
];

function rulesEmbed(guild) {
  return new EmbedBuilder()
    .setTitle(`📜 ${guild.name} — Server Rules`)
    .setDescription(RULES.map((r, i) => `**${i + 1}.** ${r}`).join("\n\n"))
    .setColor(0x5865f2)
    .setFooter({ text: "Click Accept below to get access." })
    .setTimestamp();
}

const acceptRow = new ActionRowBuilder().addComponents(
  new ButtonBuilder().setCustomId("accept_rules").setLabel("✅ I Accept").setStyle(ButtonStyle.Success)
);

// ---------- COMMANDS ----------
const commands = [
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

const commandMap = new Map(commands.map(c => [c.data.name, c]));

// ---------- REGISTER SLASH COMMANDS ----------
async function deployCommands() {
  const rest = new REST().setToken(TOKEN);
  const body = commands.map(c => c.data.toJSON());
  if (GUILD_ID) await rest.put(Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID), { body });
  else await rest.put(Routes.applicationCommands(CLIENT_ID), { body }); // global, ~1h
  console.log(`Registered ${body.length} commands.`);
}

// ---------- CLIENT ----------
const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent]
});

client.once(Events.ClientReady, async (c) => {
  console.log(`Logged in as ${c.user.tag}`);
  await deployCommands().catch(console.error);
});

client.on(Events.InteractionCreate, async (i) => {
  // Slash commands
  if (i.isChatInputCommand()) {
    const cmd = commandMap.get(i.commandName);
    if (!cmd) return;
    try {
      await cmd.run(i);
    } catch (e) {
      console.error(e);
      const msg = { content: "❌ Command failed.", ephemeral: true };
      i.replied || i.deferred ? i.followUp(msg) : i.reply(msg);
    }
    return;
  }

  // Accept-rules button
  if (i.isButton() && i.customId === "accept_rules") {
    try {
      if (VERIFIED_ROLE_ID) {
        if (i.member.roles.cache.has(VERIFIED_ROLE_ID))
          return i.reply({ content: "You already accepted the rules. ✅", ephemeral: true });
        await i.member.roles.add(VERIFIED_ROLE_ID);
      }
      await i.reply({ content: "Thanks for accepting the rules — welcome! 🎉", ephemeral: true });
    } catch (e) {
      console.error(e);
      await i.reply({ content: "Couldn't give you the role — ask staff (bot role may be too low).", ephemeral: true });
    }
  }
});

// ---------- PREFIX FALLBACK: !rules ----------
client.on(Events.MessageCreate, async (msg) => {
  if (msg.author.bot || !msg.guild) return;
  if (msg.content.trim().toLowerCase() !== "!rules") return;
  if (!msg.member.permissions.has(PermissionFlagsBits.ManageGuild))
    return msg.reply("You need **Manage Server** to post the rules.");
  await msg.channel.send({ embeds: [rulesEmbed(msg.guild)], components: [acceptRow] });
  if (msg.deletable) await msg.delete().catch(() => {});
});

client.login(MTUzMzA2NTkwMDkxODU3MTAxOQ.GeffQ3.ymL1ivsbbTcDcbXuUQv3RJTxJ2Wi5-l0_fgnGU);
