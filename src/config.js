import { loadServers } from './servers.js';

const required = (name) => {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Не задана переменная окружения ${name}`);
  return value;
};

const positiveNumber = (name, fallback) => {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
};

// Серверы Discord (ID, панели, роли) — в config/servers.json. Здесь только секреты и настройки ИИ.
export const config = {
  discord: {
    token: required('DISCORD_TOKEN'),
    servers: loadServers(new URL('../config/servers.json', import.meta.url)),
  },
  database: {
    url: required('DATABASE_URL'),
  },
  steam: {
    apiKey: process.env.STEAM_API_KEY?.trim() || null,
  },
  ai: {
    baseUrl: (process.env.CCODE_BASE_URL?.trim() || 'https://api.ccode.si/v1').replace(/\/$/, ''),
    apiKey: required('CCODE_API_KEY'),
    model: process.env.AI_MODEL?.trim() || 'deepseek-v4.1-flash-free',
    maxTokens: positiveNumber('AI_MAX_TOKENS', 700),
    contextMessages: positiveNumber('AI_CONTEXT_MESSAGES', 30),
  },
};
