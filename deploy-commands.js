import { REST, Routes } from "discord.js";
import { commands } from "./commands.js";

const rest = new REST().setToken(process.env.DISCORD_TOKEN);

export async function deployCommands() {
  const body = commands.map(c => c.data.toJSON());
  const appId = process.env.CLIENT_ID;
  const guildId = process.env.GUILD_ID; // optional: instant registration in one server

  if (guildId) await rest.put(Routes.applicationGuildCommands(appId, guildId), { body });
  else await rest.put(Routes.applicationCommands(appId), { body }); // global, ~1h to appear

  console.log(`Registered ${body.length} commands.`);
}
