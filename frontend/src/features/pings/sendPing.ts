import { record } from '../../demo';

interface DevicePing {
  uuid: string;
  battery_percent: number;
}

export async function sendPing(ping: DevicePing): Promise<void> {
  if (import.meta.env.MODE === 'demo') return record(ping.uuid, ping.battery_percent);
  let response: Response;
  try {
    response = await fetch('/api/ping', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(ping),
    });
  } catch {
    throw new Error('Could not reach the server. Try again.');
  }

  if (response.ok) return;

  if (response.status === 404) {
    throw new Error('Device not found. Check the UUID and try again.');
  }

  if (response.status === 422) {
    const details = await response.json().catch(() => null);
    const message = details?.errors?.uuid?.[0] ?? details?.errors?.battery_percent?.[0];
    throw new Error(typeof message === 'string' ? message : 'Check the device UUID and battery level.');
  }

  throw new Error('Could not send the ping. Try again.');
}
