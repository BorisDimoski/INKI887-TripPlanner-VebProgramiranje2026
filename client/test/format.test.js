import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  tripDays,
  formatMoney,
  shorten,
  fullName,
  categoryLabel,
  averageRating,
  mapsUrl,
} from '../src/utils/format.js';
test('Циклус 3 – форматирање на податоците за приказ и редослед на станиците во Google Maps', () => {
  // Двата примера проверуваат дали пресметката го вклучува последниот ден и кај еднодневно патување.
  assert.equal(tripDays('2027-06-01', '2027-06-04'), 4);
  assert.equal(tripDays('2027-06-01', '2027-06-01'), 1);
  // Проверките ги опфаќаат форматот на износот, краткиот опис, името, категоријата и просечната оцена.
  assert.match(formatMoney(123.5), /123/);
  assert.equal(shorten('abcdef', 3), 'abc…');
  assert.equal(fullName({ name: 'Ана', surname: 'Петровска' }), 'Ана Петровска');
  assert.equal(categoryLabel('stay'), 'Сместување');
  assert.equal(averageRating([{ value: 3 }, { value: 4 }]), '3.5');
  const stops = [
    { city: 'Охрид', place: 'Канео' },
    { city: 'Струга', place: 'Центар' },
    { city: 'Скопје', place: 'Плоштад' },
  ];
  // За три станици се проверуваат почетокот, меѓустаницата и целта. За една станица се проверува врската за пребарување.
  const url = new URL(mapsUrl(stops));
  assert.equal(url.searchParams.get('origin'), 'Канео, Охрид');
  assert.equal(url.searchParams.get('waypoints'), 'Центар, Струга');
  assert.equal(url.searchParams.get('destination'), 'Плоштад, Скопје');
  assert.equal(new URL(mapsUrl(stops.slice(0, 1))).searchParams.get('query'), 'Канео, Охрид');
});
