// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PingForm } from './PingForm';

const uuid = '550e8400-e29b-41d4-a716-446655440000';
const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function fillForm(device: string, battery: string) {
  fireEvent.change(screen.getByLabelText('Device UUID'), { target: { value: device } });
  fireEvent.change(screen.getByRole('spinbutton'), { target: { value: battery } });
}

function submit() {
  fireEvent.click(screen.getByRole('button', { name: 'Send' }));
}

describe('ping form', () => {
  it('requires both fields and focuses the first invalid input', () => {
    render(<PingForm />);
    fillForm('  ', '');
    submit();
    expect(screen.getByLabelText('Device UUID').getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByRole('spinbutton').getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement).toBe(screen.getByLabelText('Device UUID'));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each(['-1', '101', '35.5', ''])('rejects invalid battery value %j', battery => {
    render(<PingForm />);
    fillForm(uuid, battery);
    submit();
    expect(screen.getByText('Enter a whole number from 0 to 100.')).toBeDefined();
    expect(document.activeElement).toBe(screen.getByRole('spinbutton'));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([0, 85, 100])('posts the trimmed UUID and numeric battery value %i', async battery => {
    fetchMock.mockResolvedValue(Response.json({ status: 'ok' }));
    render(<PingForm />);
    fillForm(` ${uuid} `, String(battery));
    submit();
    await screen.findByText('Data sent successfully');
    expect(fetchMock).toHaveBeenCalledWith('/api/ping', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ uuid, battery_percent: battery }),
    });
  });

  it('links to the saved UUID after success and clears the link when the form changes', async () => {
    fetchMock.mockResolvedValue(Response.json({ status: 'ok' }));
    render(<PingForm />);
    fillForm(` ${uuid} `, '42');
    expect(screen.queryByRole('link')).toBeNull();

    submit();
    const link = await screen.findByRole('link', { name: 'View saved device' });
    expect(link.getAttribute('href')).toBe(`/api/devices/${uuid}`);

    fireEvent.change(screen.getByRole('spinbutton'), { target: { value: '41' } });
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('blocks repeat submissions while a request is pending', async () => {
    let finish!: (response: Response) => void;
    fetchMock.mockReturnValue(new Promise(resolve => { finish = resolve; }));
    render(<PingForm />);
    fillForm(uuid, '42');
    submit();
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Sending…' }).disabled).toBe(true);
    expect(screen.queryByRole('link')).toBeNull();
    fireEvent.submit(screen.getByRole('form'));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    finish(Response.json({ status: 'ok' }));
    await screen.findByText('Data sent successfully');
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Send' }).disabled).toBe(false);
  });

  it('keeps the form usable after an unknown device error and lets the user retry', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 404 }));
    fetchMock.mockResolvedValueOnce(Response.json({ status: 'ok' }));
    render(<PingForm />);
    fillForm(uuid, '12');
    submit();
    expect((await screen.findByRole('alert')).textContent).toContain('Device not found');
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getByRole<HTMLInputElement>('spinbutton').value).toBe('12');
    submit();
    await screen.findByText('Data sent successfully');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('shows a validation error returned by the API', async () => {
    const message = 'The uuid field must be a valid UUID.';
    fetchMock.mockResolvedValue(Response.json({ errors: { uuid: [message] } }, { status: 422 }));
    render(<PingForm />);
    fillForm('invalid-uuid', '84');
    submit();
    expect((await screen.findByRole('alert')).textContent).toBe(message);
  });

  it('shows a message on network failure', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    render(<PingForm />);
    fillForm(uuid, '42');
    submit();
    expect((await screen.findByRole('alert')).textContent).toContain('Could not reach the server');
    expect(screen.queryByText('Data sent successfully')).toBeNull();
  });
});
