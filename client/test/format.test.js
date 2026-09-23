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
test('Cycle 3: display transformations and ordered Google Maps route', () => {
  assert.equal(tripDays('2027-06-01', '2027-06-04'), 4);
  assert.equal(tripDays('2027-06-01', '2027-06-01'), 1);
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
  const url = new URL(mapsUrl(stops));
  assert.equal(url.searchParams.get('origin'), 'Канео, Охрид');
  assert.equal(url.searchParams.get('waypoints'), 'Центар, Струга');
  assert.equal(url.searchParams.get('destination'), 'Плоштад, Скопје');
  assert.equal(new URL(mapsUrl(stops.slice(0, 1))).searchParams.get('query'), 'Канео, Охрид');
});
