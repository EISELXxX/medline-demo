import assert from 'node:assert/strict';
import test from 'node:test';
import { appendMessage, confirmPayment, emptyDemo, parseDemo } from '../src/medline/demo.ts';
import { doctors, findDoctors, visitsForDay } from '../src/medline/catalog.ts';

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
  assert.equal(appendMessage(paid, first, '  '), paid);
  assert.equal(appendMessage(emptyDemo, first, 'Добрый день!'), emptyDemo);
  const updated = appendMessage(paid, first, ' Добрый день! ');
  const restored = parseDemo(JSON.stringify(updated));
  assert.deepEqual(restored[first].map(({ from }) => from), ['doctor', 'patient', 'doctor']);
  assert.equal(restored[first][1].text, 'Добрый день!');
  assert.equal(restored[second].length, 1);
  assert.deepEqual(parseDemo('invalid'), {});
});

test('specialty and case-insensitive name search combine', () => {
  assert.deepEqual(findDoctors('therapy', ' САДЫКОВА ').map(({ id }) => id), ['aidana']);
  assert.equal(findDoctors('cardiology', 'Садыкова').length, 0);
});

test('calendar includes a populated day and an empty day', () => {
  assert.equal(visitsForDay('2026-12-12')[0].doctorId, 'aidana');
  assert.deepEqual(visitsForDay('2026-12-13'), []);
});
