import { useRef, useState, type FormEvent } from 'react';
import { RegisteredDevicePicker } from '../devices/RegisteredDevicePicker';
import { FormMessage, type Submission } from './FormMessage';
import { sendPing } from './sendPing';
import './PingForm.css';

export function PingForm() {
  const [fields, setFields] = useState({ uuid: '', battery_percent: '' });
  const [showErrors, setShowErrors] = useState(false);
  const [submission, setSubmission] = useState<Submission>({ state: 'idle' });
  const uuidInput = useRef<HTMLInputElement>(null);
  const batteryInput = useRef<HTMLInputElement>(null);

  const uuid = fields.uuid.trim();
  const battery = Number(fields.battery_percent);
  const validBattery = fields.battery_percent !== ''
    && Number.isInteger(battery) && battery >= 0 && battery <= 100;
  const sending = submission.state === 'sending';

  function updateField(name: keyof typeof fields, value: string) {
    setFields(current => ({ ...current, [name]: value }));
    setSubmission({ state: 'idle' });
  }

  function chooseDevice(uuid: string) {
    updateField('uuid', uuid);
    batteryInput.current?.focus();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;

    if (!uuid || !validBattery) {
      setShowErrors(true);
      const firstInvalid = !uuid ? uuidInput : batteryInput;
      firstInvalid.current?.focus();
      return;
    }

    setShowErrors(false);
    setSubmission({ state: 'sending' });
    try {
      await sendPing({ uuid, battery_percent: battery });
      setSubmission({ state: 'success', uuid });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not send the ping. Try again.';
      setSubmission({ state: 'error', message });
    }
  }

  const uuidInvalid = showErrors && !uuid;
  const batteryInvalid = showErrors && !validBattery;

  return (
    <main className="ping-screen">
      <section className="panel" aria-labelledby="ping-title">
        <header className="panel-header">
          <h1 id="ping-title">Device ping</h1>
          <p>{import.meta.env.MODE === 'demo'
            ? 'Interactive demo · Choose a sensor below. The last five readings stay in this tab until you refresh.'
            : 'Report the battery level of a registered device.'}</p>
        </header>

        <form className="ping-form" onSubmit={handleSubmit} aria-labelledby="ping-title" noValidate>
          <div className="field">
            <label htmlFor="uuid">Device UUID</label>
            <input
              id="uuid" name="uuid" type="text" ref={uuidInput}
              value={fields.uuid} onChange={event => updateField('uuid', event.target.value)}
              autoComplete="off" autoCapitalize="none" spellCheck={false} required readOnly={sending}
              placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
              aria-invalid={uuidInvalid} aria-describedby={uuidInvalid ? 'uuid-error' : undefined}
            />
            {uuidInvalid && <p className="field-error" id="uuid-error" role="alert">Enter the device UUID.</p>}
            <RegisteredDevicePicker key={sending ? 'sending' : 'editing'} disabled={sending} onChoose={chooseDevice} />
          </div>

          <div className="field">
            <label htmlFor="battery">Battery level (%)</label>
            <input
              id="battery" name="battery_percent" type="number" ref={batteryInput}
              value={fields.battery_percent} onChange={event => updateField('battery_percent', event.target.value)}
              min={0} max={100} step={1} inputMode="numeric" required readOnly={sending}
              aria-invalid={batteryInvalid} aria-describedby={batteryInvalid ? 'battery-error' : 'battery-hint'}
            />
            {batteryInvalid ? (
              <p className="field-error" id="battery-error" role="alert">Enter a whole number from 0 to 100.</p>
            ) : (
              <p className="hint" id="battery-hint">Whole number from 0 to 100.</p>
            )}
          </div>

          <button type="submit" disabled={sending}>{sending ? 'Sending…' : 'Send'}</button>
          <FormMessage submission={submission} />
        </form>
      </section>
    </main>
  );
}
