import { useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { useDeviceSearch } from './useDeviceSearch';
import './RegisteredDevicePicker.css';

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
    <div onKeyDown={handleEscape}>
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
  const search = useDeviceSearch();
  const { query, devices, pageNumber } = search;
  const searchInput = useRef<HTMLInputElement>(null);
  const options = useRef<HTMLUListElement>(null);

  function changePage(event: MouseEvent<HTMLButtonElement>, navigate: () => void) {
    if (event.detail === 0) searchInput.current?.focus();
    navigate();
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
          value={query} onChange={event => search.setQuery(event.target.value)}
        />
        {query && <button type="button" aria-label="Clear search" disabled={disabled} onClick={() => {
          search.clearQuery();
          searchInput.current?.focus();
        }}>Clear</button>}
      </div>
      {search.status === 'loading' && <p className="hint" role="status">Searching…</p>}
      {search.status === 'error' && (
        <div className="search-feedback">
          <p className="field-error" role="alert">Could not load devices. You can still enter a known UUID.</p>
          <button type="button" disabled={disabled} onClick={search.retry}>Retry</button>
        </div>
      )}
      {search.status === 'ready' && (devices.length > 0 ? (
        <>
          <p className="visually-hidden" role="status">Page {pageNumber}, {devices.length} {devices.length === 1 ? 'device' : 'devices'}.</p>
          <ul className="device-options" aria-label="Registered devices" ref={options}>
            {devices.map(device => (
              <li key={device.uuid}>
                <button type="button" disabled={disabled} onClick={() => onChoose(device.uuid)}>
                  <strong>{device.name}</strong>{' '}
                  <span>{device.uuid}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="hint" role="status">{query.trim() || pageNumber > 1
          ? 'No matching devices. Try another name or UUID.'
          : <>No devices are registered. Run <code>php artisan db:seed</code> in <code>backend/</code> to add the demo device.</>}
        </p>
      ))}
      {(pageNumber > 1 || search.hasNextPage) && (
        <nav className="picker-pages" aria-label="Device search pages">
          <button type="button" disabled={disabled || pageNumber === 1} onClick={event => changePage(event, search.previousPage)}>
            Previous
          </button>
          <span>Page {pageNumber}</span>
          <button type="button" disabled={disabled || !search.hasNextPage} onClick={event => changePage(event, search.nextPage)}>
            Next
          </button>
        </nav>
      )}
    </div>
  );
}
