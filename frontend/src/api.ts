export interface DevicePing {
  uuid: string;
  battery_percent: number;
}

export interface RegisteredDevice {
  uuid: string;
  name: string;
}

export interface DeviceSearchPage {
  devices: RegisteredDevice[];
  next_cursor: string | null;
}

export async function searchDevices(query: string, cursor: string | undefined, signal: AbortSignal): Promise<DeviceSearchPage> {
  const params = new URLSearchParams();
  const term = query.trim();
  if (term) params.set('q', term);
  if (cursor) params.set('cursor', cursor);
  const url = '/api/devices/search' + (params.size ? `?${params}` : '');
  const response = await fetch(url, { headers: { Accept: 'application/json' }, signal });
  if (!response.ok) throw new Error('Could not load registered devices.');

  const { devices, next_cursor } = (await response.json()) ?? {};
  if (!Array.isArray(devices) || !devices.every(device =>
    typeof device?.uuid === 'string' && typeof device?.name === 'string',
  ) || (next_cursor !== null && typeof next_cursor !== 'string')) {
    throw new Error('Invalid device search response.');
  }
  return { devices, next_cursor };
}

export async function sendPing(ping: DevicePing): Promise<void> {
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
