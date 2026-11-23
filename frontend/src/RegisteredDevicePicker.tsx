import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { searchDevices, type DeviceSearchPage } from './api';

type Lookup = { state: 'loading' | 'error' } | { state: 'ready'; page: DeviceSearchPage };

interface Props {
  disabled: boolean;
  onChoose: (uuid: string) => void;
}

export function RegisteredDevicePicker({ disabled, onChoose }: Props) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);

  function choose(uuid: string) {
    setOpen(false);
    onChoose(uuid);
  }

  function handleEscape(event: KeyboardEvent<HTMLDivElement>) {
    if (open && event.key === 'Escape' && !event.nativeEvent.isComposing) {
      event.preventDefault();
      setOpen(false);
      trigger.current?.focus();
    }
  }

  return (
    <div className="device-picker" onKeyDown={handleEscape}>
      <button
        type="button" ref={trigger} className="picker-toggle" disabled={disabled}
        onClick={() => setOpen(value => !value)} aria-expanded={open} aria-controls={open ? 'device-search-panel' : undefined}
      >
        {open ? 'Close device search' : 'Choose a registered device'}
      </button>
      {open && <DeviceSearch disabled={disabled} onChoose={choose} />}
    </div>
  );
}

function DeviceSearch({ disabled, onChoose }: Props) {
  const [request, setRequest] = useState({ query: '', cursors: [] as string[], debounce: false });
  const [lookup, setLookup] = useState<Lookup>({ state: 'loading' });
  const searchInput = useRef<HTMLInputElement>(null);
  const options = useRef<HTMLUListElement>(null);
  const { query, cursors } = request;
  const page = lookup.state === 'ready' ? lookup.page : null;

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const result = await searchDevices(request.query, request.cursors.at(-1), controller.signal);
        if (!controller.signal.aborted) setLookup({ state: 'ready', page: result });
      } catch {
        if (!controller.signal.aborted) setLookup({ state: 'error' });
      }
    }, request.debounce ? 250 : 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [request]);

  function load(query: string, cursors: string[], debounce = false) {
    setLookup({ state: 'loading' });
    setRequest({ query, cursors, debounce });
  }

  function changePage(event: MouseEvent<HTMLButtonElement>, nextCursors: string[]) {
    if (event.detail === 0) searchInput.current?.focus();
    load(query, nextCursors);
  }

  function navigateResults(event: KeyboardEvent<HTMLDivElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Enter' && event.target === searchInput.current) {
      event.preventDefault();
      options.current?.querySelector('button')?.focus();
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const buttons = Array.from(options.current?.querySelectorAll('button') ?? []);
    const items = [searchInput.current, ...buttons];
    const index = items.findIndex(item => item === event.target);
    if (index < 0) return;
    event.preventDefault();
    items[index + (event.key === 'ArrowDown' ? 1 : -1)]?.focus();
  }

  return (
    <div id="device-search-panel" className="picker-panel" onKeyDown={navigateResults}>
      <label htmlFor="device-search">Search devices</label>
      <div className="search-row">
        <input
          id="device-search" type="search" ref={searchInput} autoFocus disabled={disabled}
          placeholder="Name or UUID" autoComplete="off" spellCheck={false} maxLength={255}
          value={query} onChange={event => load(event.target.value, [], true)}
        />
        {query && <button type="button" aria-label="Clear search" disabled={disabled} onClick={() => {
          load('', []);
          searchInput.current?.focus();
        }}>Clear</button>}
      </div>
      {lookup.state === 'loading' && <p className="hint" role="status">Searching…</p>}
      {lookup.state === 'error' && (
        <div className="search-feedback">
          <p className="field-error" role="alert">Could not load devices. You can still enter a known UUID.</p>
          <button type="button" disabled={disabled} onClick={() => load(query, cursors)}>Retry</button>
        </div>
      )}
      {page && (page.devices.length > 0 ? (
        <>
          <p className="visually-hidden" role="status">Page {cursors.length + 1}, {page.devices.length} {page.devices.length === 1 ? 'device' : 'devices'}.</p>
          <ul className="device-options" aria-label="Registered devices" ref={options}>
            {page.devices.map(device => (
              <li key={device.uuid}>
                <button type="button" disabled={disabled} onClick={() => onChoose(device.uuid)}>
                  <strong>{device.name}</strong>
                  <span>{device.uuid}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="hint" role="status">{query.trim() || cursors.length > 0
          ? 'No matching devices. Try another name or UUID.'
          : <>No devices are registered. Run <code>php artisan db:seed</code> in <code>backend/</code> to add the demo device.</>}
        </p>
      ))}
      {(cursors.length > 0 || page?.next_cursor) && (
        <nav className="picker-pages" aria-label="Device search pages">
          <button type="button" disabled={disabled || cursors.length === 0} onClick={event => changePage(event, cursors.slice(0, -1))}>
            Previous
          </button>
          <span>Page {cursors.length + 1}</span>
          <button type="button" disabled={disabled || !page?.next_cursor} onClick={event => {
            if (page?.next_cursor) changePage(event, [...cursors, page.next_cursor]);
          }}>Next</button>
        </nav>
      )}
    </div>
  );
}
