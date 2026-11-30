import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addressesBot, isTicketQuestion } from '../src/tickets.js';

const BOT_ID = '1396809640846557247';

test('слово «бот» как обращение к боту распознаётся', () => {
  assert.equal(addressesBot('бот', BOT_ID), true);
  assert.equal(addressesBot('ку, бот?', BOT_ID), true);
});

test('обращение по текущему имени бота распознаётся без учёта регистра', () => {
  assert.equal(addressesBot('ticket.helper, ответь', BOT_ID, 'Ticket.Helper'), true);
  assert.equal(addressesBot('ticketahelper, ответь', BOT_ID, 'Ticket.Helper'), false);
  assert.equal(addressesBot('TestTicket.Helper, ответь', BOT_ID, 'Ticket.Helper'), false);
});

test('упоминание бота через @ распознаётся', () => {
  assert.equal(addressesBot(`<@${BOT_ID}> привет`, BOT_ID), true);
});

test('слова с «бот» внутри (работа, ботинки) не считаются обращением', () => {
  assert.equal(addressesBot('работа в понедельник', BOT_ID), false);
  assert.equal(addressesBot('новые ботинки', BOT_ID), false);
});

test('обычная фраза модератора к игроку не считается обращением к боту', () => {
  assert.equal(addressesBot('скоро проверим вас', BOT_ID), false);
  assert.equal(addressesBot('ку', BOT_ID), false);
});

test('в тикете распознаются вопросы с вопросительным знаком и без него', () => {
  assert.equal(isTicketQuestion('Какой сейчас статус моей заявки и что мне делать дальше'), true);
  assert.equal(isTicketQuestion('Подскажите, когда будет обзвон'), true);
  assert.equal(isTicketQuestion('Есть новости по заявке?'), true);
});

test('обычные реплики в тикете не запускают вопрос к модели', () => {
  assert.equal(isTicketQuestion('скоро'), false);
  assert.equal(isTicketQuestion('скоро?'), false);
  assert.equal(isTicketQuestion('так что закрепить нужно будет там всё'), false);
  assert.equal(isTicketQuestion('короч мирон сто проц это прочитаешь'), false);
  assert.equal(isTicketQuestion('спасибо, всё понял'), false);
});
