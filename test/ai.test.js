import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createAiClient } from '../src/ai.js';
import { buildMessages } from '../src/assistant.js';

const ticket = {
  username: 'florikrossee',
  status: 'open',
  answers: [{ id: 'hours', label: 'Сколько у вас часов?', value: '4к' }],
};

const jsonResponse = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

test('клиент шлёт запрос в формате chat/completions и возвращает текст ответа', async () => {
  let captured;
  const fetchImpl = async (url, init) => {
    captured = { url, init, body: JSON.parse(init.body) };
    return jsonResponse({ choices: [{ message: { content: '  Здравствуйте!  ' } }] });
  };
  const ai = createAiClient({
    baseUrl: 'https://api.ccode.si/v1',
    apiKey: 'test-key',
    model: 'deepseek-v4.1-flash-free',
    maxTokens: 300,
    fetchImpl,
  });

  const messages = buildMessages(ticket, [{ role: 'user', content: 'Когда ответите?' }]);
  const reply = await ai.complete(messages);

  assert.equal(reply, 'Здравствуйте!');
  assert.equal(captured.url, 'https://api.ccode.si/v1/chat/completions');
  assert.equal(captured.init.headers.Authorization, 'Bearer test-key');
  assert.equal(captured.body.model, 'deepseek-v4.1-flash-free');
  assert.equal(captured.body.max_tokens, 300);
  assert.deepEqual(captured.body.messages, messages);
});

test('конфигурация использует ключ CCode и позволяет задать модель для внешнего API', () => {
  const readAiConfig = (overrides = {}) => {
    const configUrl = new URL('../src/config.js', import.meta.url).href;
    const script = `import { config } from ${JSON.stringify(configUrl)}; console.log(JSON.stringify(config.ai));`;
    const result = execFileSync(process.execPath, ['--input-type=module', '-e', script], {
      encoding: 'utf8',
      env: {
        DISCORD_TOKEN: 'test-discord',
        DATABASE_URL: 'postgres://test',
        CCODE_API_KEY: 'test-ccode',
        ...overrides,
      },
    });
    return JSON.parse(result);
  };

  const config = readAiConfig();
  assert.equal(config.apiKey, 'test-ccode');
  assert.equal(config.baseUrl, 'https://api.ccode.si/v1');
  assert.equal(config.model, 'deepseek-v4.1-flash-free');
  assert.equal(readAiConfig({ AI_MODEL: 'deepseek-v4.1-flash' }).model, 'deepseek-v4.1-flash');
});

test('HTTP-ошибка и пустой ответ превращаются в исключение', async () => {
  const failing = createAiClient({
    baseUrl: 'https://x', apiKey: 'k', model: 'm', maxTokens: 10,
    fetchImpl: async () => new Response('limit exceeded', { status: 429 }),
  });
  await assert.rejects(failing.complete([]), /AI HTTP 429/);

  const empty = createAiClient({
    baseUrl: 'https://x', apiKey: 'k', model: 'm', maxTokens: 10,
    fetchImpl: async () => jsonResponse({ choices: [{ message: { content: '' } }] }),
  });
  await assert.rejects(empty.complete([]), /пустой ответ/);
});

test('сообщения модерации и системные события попадают в контекст с понятными пометками', () => {
  const messages = buildMessages(ticket, [
    { role: 'user', author_name: 'florikrossee', content: 'Когда ответите?' },
    { role: 'staff', author_name: 'Moder', content: 'Скоро позвоним' },
    { role: 'system', author_name: null, content: 'Статус заявки: игрок вызван на обзвон' },
    { role: 'assistant', author_name: 'Ассистент', content: 'Ожидайте обзвона.' },
  ]);

  assert.equal(messages[0].role, 'system');
  assert.match(messages[1].content, /Статус заявки: заявка получена/);
  assert.match(messages[1].content, /Сколько у вас часов\? 4к/);
  assert.deepEqual(messages[3], { role: 'user', content: '[Модератор Moder]: Скоро позвоним' });
  assert.deepEqual(messages[4], { role: 'user', content: '[Система]: Статус заявки: игрок вызван на обзвон' });
  assert.deepEqual(messages[5], { role: 'assistant', content: 'Ожидайте обзвона.' });
});
