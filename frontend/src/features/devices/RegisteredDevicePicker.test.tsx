// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RegisteredDevicePicker } from './RegisteredDevicePicker';
import type { RegisteredDevice } from './searchDevices';

const fetchMock = vi.fn<typeof fetch>();
const storage = { uuid: '550e8400-e29b-41d4-a716-446655440000', name: 'Storage' };
const hallway = { uuid: 'fe4adcca-c467-422b-96b0-fb939cfc7bda', name: 'Hallway' };

function page(devices: RegisteredDevice[], next_cursor: string | null = null) {
  return Response.json({ devices, next_cursor });
}

function openPicker() {
  const trigger = screen.getByRole('button', { name: 'Choose a registered device' });
  fireEvent.click(trigger);
  return screen.getByRole('searchbox', { name: 'Search devices' });
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('device search', () => {
  it('focuses search, supports arrow navigation and returns focus when cancelled', async () => {
    fetchMock.mockResolvedValueOnce(page([storage, hallway]));
    const onChoose = vi.fn();
    render(<RegisteredDevicePicker disabled={false} onChoose={onChoose} />);
    const search = openPicker();
    expect(document.activeElement).toBe(search);
    const first = await screen.findByRole('button', { name: /Storage/ });
    const second = screen.getByRole('button', { name: /Hallway/ });

    expect(fireEvent.keyDown(search, { key: 'Enter' })).toBe(false);
    expect(document.activeElement).toBe(first);
    fireEvent.keyDown(first, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(search);
    fireEvent.keyDown(search, { key: 'ArrowDown' });
    fireEvent.keyDown(first, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(second);
    fireEvent.keyDown(second, { key: 'Escape' });
    expect(screen.queryByRole('searchbox')).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Choose a registered device' }));
    expect(onChoose).not.toHaveBeenCalled();
  });

  it('renders one page at a time, preserves the search on navigation and resets the cursor when it changes', async () => {
    const firstPage = Array.from({ length: 10 }, (_, index) => ({
      uuid: `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
      name: `Meter ${index}`,
    }));
    fetchMock.mockResolvedValueOnce(page([hallway]));
    fetchMock.mockResolvedValueOnce(page(firstPage, '11'));
    fetchMock.mockResolvedValueOnce(page([storage]));
    fetchMock.mockResolvedValueOnce(page(firstPage, '11'));
    fetchMock.mockResolvedValueOnce(page([storage]));
    fetchMock.mockResolvedValueOnce(page([hallway]));
    render(<RegisteredDevicePicker disabled={false} onChoose={vi.fn()} />);
    const search = openPicker();
    await screen.findByRole('button', { name: /Hallway/ });

    fireEvent.change(search, { target: { value: 'meter east' } });
    await screen.findByText('Page 1');
    expect(screen.getAllByRole('listitem')).toHaveLength(10);
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Previous' }).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    await screen.findByRole('button', { name: /Storage/ });
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(screen.getByText('Page 2')).toBeDefined();
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Next' }).disabled).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Previous' }));
    await screen.findByText('Page 1');
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    await screen.findByRole('button', { name: /Storage/ });
    fireEvent.change(search, { target: { value: 'hall' } });
    await screen.findByRole('button', { name: /Hallway/ });
    expect(screen.queryByText('Page 2')).toBeNull();
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      '/api/devices/search', '/api/devices/search?q=meter+east', '/api/devices/search?q=meter+east&cursor=11',
      '/api/devices/search?q=meter+east', '/api/devices/search?q=meter+east&cursor=11', '/api/devices/search?q=hall',
    ]);
  });

  it('coalesces typing and discards a stale response even if the old request completes last', async () => {
    let finishOld!: (response: Response) => void;
    fetchMock.mockResolvedValueOnce(page([]));
    fetchMock.mockReturnValueOnce(new Promise(resolve => { finishOld = resolve; }));
    fetchMock.mockResolvedValueOnce(page([hallway]));
    render(<RegisteredDevicePicker disabled={false} onChoose={vi.fn()} />);
    const search = openPicker();
    await screen.findByText('php artisan db:seed');

    fireEvent.change(search, { target: { value: 's' } });
    fireEvent.change(search, { target: { value: 'stor' } });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    const [oldUrl, oldOptions] = fetchMock.mock.calls[1];
    expect(oldUrl).toBe('/api/devices/search?q=stor');
    fireEvent.change(search, { target: { value: 'hall' } });
    expect(oldOptions?.signal?.aborted).toBe(true);
    await screen.findByRole('button', { name: /Hallway/ });
    await act(async () => finishOld(page([storage])));
    expect(screen.getByRole('button', { name: /Hallway/ })).toBeDefined();
    expect(screen.queryByRole('button', { name: /Storage/ })).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('distinguishes an empty registry from a filter with no matches and can clear the filter', async () => {
    fetchMock.mockResolvedValueOnce(page([]));
    fetchMock.mockResolvedValueOnce(page([]));
    fetchMock.mockResolvedValueOnce(page([storage]));
    render(<RegisteredDevicePicker disabled={false} onChoose={vi.fn()} />);
    const search = openPicker();
    await screen.findByText('php artisan db:seed');
    fireEvent.change(search, { target: { value: 'no such device' } });
    await screen.findByText(/No matching devices/);
    expect(screen.queryByText('php artisan db:seed')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    await screen.findByRole('button', { name: /Storage/ });
    expect(document.activeElement).toBe(search);
    expect(fetchMock.mock.calls.at(-1)?.[0]).toBe('/api/devices/search');
  });

  it('cancels an unfinished lookup when closed and starts fresh on reopening', async () => {
    let finishFirst!: (response: Response) => void;
    fetchMock.mockReturnValueOnce(new Promise(resolve => { finishFirst = resolve; }));
    fetchMock.mockResolvedValueOnce(page([hallway]));
    render(<RegisteredDevicePicker disabled={false} onChoose={vi.fn()} />);
    const search = openPicker();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    fireEvent.keyDown(search, { key: 'Escape' });
    expect(fetchMock.mock.calls[0][1]?.signal?.aborted).toBe(true);
    openPicker();
    await screen.findByRole('button', { name: /Hallway/ });
    await act(async () => finishFirst(page([storage])));
    expect(screen.queryByRole('button', { name: /Storage/ })).toBeNull();
    expect(screen.getByRole('button', { name: /Hallway/ })).toBeDefined();
  });
});
