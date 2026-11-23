import { useEffect, useState } from 'react';
import { searchDevices, type DeviceSearchPage } from './searchDevices';

interface SearchRequest {
  query: string;
  cursors: string[];
  debounce: boolean;
}

type SearchResult = { status: 'loading' | 'error' } | { status: 'ready'; page: DeviceSearchPage };

export function useDeviceSearch() {
  const [request, setRequest] = useState<SearchRequest>({ query: '', cursors: [], debounce: false });
  const [result, setResult] = useState<SearchResult>({ status: 'loading' });
  const { query, cursors } = request;
  const page = result.status === 'ready' ? result.page : null;
  const nextCursor = page?.next_cursor;

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const page = await searchDevices(request.query, request.cursors.at(-1), controller.signal);
        if (!controller.signal.aborted) setResult({ status: 'ready', page });
      } catch {
        if (!controller.signal.aborted) setResult({ status: 'error' });
      }
    }, request.debounce ? 250 : 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [request]);

  function load(query: string, cursors: string[], debounce = false) {
    setResult({ status: 'loading' });
    setRequest({ query, cursors, debounce });
  }

  return {
    query,
    status: result.status,
    devices: page?.devices ?? [],
    pageNumber: cursors.length + 1,
    hasNextPage: Boolean(nextCursor),
    setQuery: (value: string) => load(value, [], true),
    clearQuery: () => load('', []),
    retry: () => load(query, cursors),
    previousPage: () => load(query, cursors.slice(0, -1)),
    nextPage() {
      if (nextCursor) load(query, [...cursors, nextCursor]);
    },
  };
}
