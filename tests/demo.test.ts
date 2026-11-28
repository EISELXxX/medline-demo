import assert from 'node:assert/strict';
import test from 'node:test';
import { appendAttachment, confirmPayment, emptyDemo, messageText, parseDemo, queueMessage, replyToPending } from '../src/medline/demo.ts';
import { doctors, findDoctors, specialties, visitsForDay } from '../src/medline/catalog.ts';
import { initialSchedule, moveVisit, parseSchedule } from '../src/medline/schedule.ts';
import { normalizeDemoPhone, readDemoAccess } from '../src/medline/access-model.ts';

test('confirmation opens only one conversation per known doctor', () => {
  const confirmed = confirmPayment(emptyDemo, doctors[0].id);
  assert.deepEqual(Object.keys(confirmed), [doctors[0].id]);
  assert.equal(confirmPayment(confirmed, doctors[0].id), confirmed);
  assert.equal(confirmPayment(confirmed, 'unknown'), confirmed);
});

test('messages and demo replies are isolated per doctor and survive a reload', () => {
  const first = doctors[0].id;
  const second = doctors[1].id;
  const paid = confirmPayment(confirmPayment(emptyDemo, first), second);
  assert.equal(queueMessage(paid, first, '  '), paid);
  assert.equal(queueMessage(emptyDemo, first, 'Добрый день!'), emptyDemo);
  const queued = queueMessage(paid, first, ' Добрый день! ');
  const pending = parseDemo(JSON.stringify(queued));
  assert.deepEqual(pending[first].at(-1)?.pendingReply, true);
  assert.equal(replyToPending(pending, second), pending);
  const restored = replyToPending(pending, first);
  assert.equal(replyToPending(restored, first), restored);
  assert.equal(restored[first].at(-2)?.pendingReply, undefined);
  assert.deepEqual(restored[first].slice(-2).map(({ from }) => from), ['patient', 'doctor']);
  assert.equal(restored[first].at(-2)?.text, 'Добрый день!');
  assert.equal(restored[second].length, 1);
  assert.deepEqual(parseDemo('invalid'), {});
});

test('scripted dialogue and sample attachments can be translated after a reload', () => {
  const chats = confirmPayment(emptyDemo, 'aidana');
  assert.equal(chats.aidana.length, 7);
  assert.equal(messageText(chats.aidana[0], 'en'), 'Hello! How can I help?');
  assert.equal(appendAttachment(emptyDemo, 'aidana', 'photo'), emptyDemo);
  const restored = parseDemo(JSON.stringify(appendAttachment(chats, 'aidana', 'photo')));
  assert.equal(restored.aidana.at(-2)?.attachment, 'photo');
  assert.equal(messageText(restored.aidana.at(-2)!, 'kk'), 'Үлгі фотосурет.jpg');
});

test('demo entry normalizes Kazakhstan phone numbers and restores only the session fields', () => {
  assert.equal(normalizeDemoPhone('8 (700) 000-00-00'), '+77000000000');
  assert.equal(normalizeDemoPhone('+1 555 010 1234'), null);
  assert.deepEqual(readDemoAccess('{"kind":"account","phone":"7000000000","password":"example"}'),
    { kind: 'account', phone: '+77000000000' });
  assert.equal(readDemoAccess('{"kind":"account","phone":"123"}'), null);
});

test('specialty and case-insensitive name search combine', () => {
  assert.deepEqual(findDoctors('therapy', ' САДЫКОВА ').map(({ id }) => id), ['aidana']);
  assert.equal(findDoctors('cardiology', 'Садыкова').length, 0);
});

test('each specialty on the home screen leads to at least one demo doctor', () => {
  for (const { id, label } of specialties) {
    assert.ok(findDoctors(id, '').length > 0, label);
  }
});

test('calendar includes a populated day and an empty day', () => {
  assert.equal(visitsForDay('2026-12-12')[0].doctorId, 'aidana');
  assert.deepEqual(visitsForDay('2026-12-13'), []);
});

test('moving a visit updates the agenda, persists and rejects an occupied slot', () => {
  const selected = initialSchedule[0];
  assert.equal(moveVisit(initialSchedule, selected.id, '2026-12-12', '14:00'), initialSchedule);
  assert.equal(moveVisit(initialSchedule, selected.id, '2026-12-32', '14:00'), initialSchedule);
  const moved = moveVisit(initialSchedule, selected.id, '2026-12-13', '14:00');
  assert.equal(moved.find(({ id }) => id === selected.id)?.day, '2026-12-13');
  assert.deepEqual(parseSchedule(JSON.stringify(moved)), moved);
});
