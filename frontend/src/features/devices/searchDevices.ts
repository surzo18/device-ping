import { findSensors } from '../../demo';

export interface RegisteredDevice {
  uuid: string;
  name: string;
}

export interface DeviceSearchPage {
  devices: RegisteredDevice[];
  next_cursor: string | null;
}

export async function searchDevices(query: string, cursor: string | undefined, signal: AbortSignal): Promise<DeviceSearchPage> {
  if (import.meta.env.MODE === 'demo') {
    signal.throwIfAborted();
    return findSensors(query, cursor);
  }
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
