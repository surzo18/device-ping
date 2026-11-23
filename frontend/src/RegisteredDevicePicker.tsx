import { useState } from 'react';
import { getRegisteredDevices, type RegisteredDevice } from './api';

type Lookup =
  | { state: 'idle' | 'loading' | 'error' }
  | { state: 'ready'; devices: RegisteredDevice[] };

interface Props {
  disabled: boolean;
  onChoose: (uuid: string) => void;
}

export function RegisteredDevicePicker({ disabled, onChoose }: Props) {
  const [lookup, setLookup] = useState<Lookup>({ state: 'idle' });
  const devices = lookup.state === 'ready' ? lookup.devices : [];

  async function toggleDevices() {
    if (devices.length > 0) {
      setLookup({ state: 'idle' });
      return;
    }

    setLookup({ state: 'loading' });
    try {
      const devices = await getRegisteredDevices();
      setLookup({ state: 'ready', devices });
    } catch {
      setLookup({ state: 'error' });
    }
  }

  function chooseDevice(uuid: string) {
    onChoose(uuid);
    setLookup({ state: 'idle' });
  }

  return (
    <div className="device-picker">
      <button
        type="button" className="picker-toggle" onClick={toggleDevices}
        disabled={disabled || lookup.state === 'loading'}
        aria-expanded={devices.length > 0} aria-controls="registered-device-list"
      >
        {devices.length > 0 ? 'Hide registered devices' : 'Choose a registered device'}
      </button>
      <div id="registered-device-list">
        {lookup.state === 'loading' && <p className="hint" role="status">Loading devices…</p>}
        {lookup.state === 'error' && (
          <p className="field-error" role="alert">Could not load devices. Choose again to retry, or enter a known UUID.</p>
        )}
        {lookup.state === 'ready' && devices.length === 0 && (
          <p className="hint" role="status">No devices are registered. Run <code>php artisan db:seed</code> in <code>backend/</code>, then choose again.</p>
        )}
        {devices.length > 0 && (
          <ul className="device-options" aria-label="Registered devices">
            {devices.map(device => (
              <li key={device.uuid}>
                <button type="button" disabled={disabled} onClick={() => chooseDevice(device.uuid)}>
                  <strong>{device.name}</strong>
                  <span>{device.uuid}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
