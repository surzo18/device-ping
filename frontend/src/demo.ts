const sensors = /* @__PURE__ */ Array.from({ length: 24 }, (_, i) => ({
  uuid: '10000000-0000-4000-8000-' + String(i + 1).padStart(12, '0'),
  name: 'Sensor ' + String(i + 1).padStart(2, '0'),
}));

export function findSensors(query: string, cursor?: string) {
  const term = query.trim().toLowerCase();
  const matches = sensors.filter(sensor =>
    sensor.name.toLowerCase().includes(term) || sensor.uuid.includes(term));
  const start = Number(cursor ?? 0);
  const end = start + 5;
  return { devices: matches.slice(start, end), next_cursor: end < matches.length ? String(end) : null };
}

const readings = new Map<string, number[]>();

export function record(uuid: string, percent: number) {
  if (!sensors.some(sensor => sensor.uuid === uuid)) {
    throw new Error('Device not found. Check the UUID and try again.');
  }
  if (!Number.isInteger(percent) || percent < 0 || percent > 100) {
    throw new Error('Enter a whole number from 0 to 100.');
  }
  readings.set(uuid, [percent, ...(readings.get(uuid) ?? [])].slice(0, 5));
}

export function preview(uuid: string) {
  return { name: sensors.find(sensor => sensor.uuid === uuid)?.name, history: readings.get(uuid) ?? [] };
}
