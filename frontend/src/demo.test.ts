import { expect, it } from 'vitest';
import { findSensors, preview, record } from './demo';

it('paginates filtered results and finds a single sensor by UUID', () => {
  const first = findSensors(' SENSOR 0 ');
  const second = findSensors('sensor 0', first.next_cursor!);
  expect(second.next_cursor).toBeNull();
  expect([...first.devices, ...second.devices].map(s => s.name)).toHaveLength(9);
  expect(findSensors(second.devices[0].uuid).devices).toEqual([second.devices[0]]);
});

it('preserves zero and keeps only five recent readings per device', () => {
  const [a, b] = findSensors('').devices;
  for (const n of [10, 20, 30, 40, 100, 0]) record(a.uuid, n);
  expect(preview(a.uuid).history).toEqual([0, 100, 40, 30, 20]);
  expect(preview(b.uuid).history).toEqual([]);
  expect(() => record('unknown', 0)).toThrow('not found');
  expect(() => record(a.uuid, 101)).toThrow('whole number');
});
