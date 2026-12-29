import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { focusManager } from '@tanstack/react-query';

let mockFocused = true;
jest.mock('@react-navigation/native', () => {
  const ReactMock = require('react');
  return {
    useIsFocused: () => mockFocused,
    // Like React Navigation: runs on focus, cleans up on blur.
    useFocusEffect: (callback: () => void | (() => void)) => {
      const focused = mockFocused;
      ReactMock.useEffect(() => (focused ? callback() : undefined), [callback, focused]);
    },
  };
});

const mockNetListeners: Array<(state: { isConnected: boolean; isInternetReachable: boolean | null }) => void> = [];
jest.mock('@react-native-community/netinfo', () => ({
  addEventListener: (listener: (state: unknown) => void) => {
    mockNetListeners.push(listener as never);
    return () => mockNetListeners.splice(mockNetListeners.indexOf(listener as never), 1);
  },
}));

const mockGetServiceDetails = jest.fn();
jest.mock('../../src/modules/services/api/ServiceAPI', () => ({
  getServiceDetails: (...args: unknown[]) => mockGetServiceDetails(...args),
}));

const { useServiceAutoRefresh } = require('../../src/modules/services/hooks/useServiceAutoRefresh');
const { useServiceDetails, SERVICE_UNAVAILABLE_MESSAGE } = require('../../src/modules/services/hooks/useServiceDetails');
const { invalidateCachedService } = require('../../src/modules/services/utils/serviceCache');
const panRaw = require('./fixtures/pan-details.json');

type Opts = { intervalMs?: number | null; enabled?: boolean; refreshOnMount?: boolean };
function Probe({ refresh, opts }: { refresh: (reason: string) => unknown; opts?: Opts }) {
  useServiceAutoRefresh(refresh, opts);
  return null;
}

const network = (online: boolean) =>
  act(() => { mockNetListeners.slice().forEach(fn => fn({ isConnected: online, isInternetReachable: online ? true : false })); });
const flush = () => act(async () => { await Promise.resolve(); await Promise.resolve(); });

beforeEach(() => {
  jest.useFakeTimers();
  mockFocused = true;
  focusManager.setFocused(true);
  mockGetServiceDetails.mockReset();
});
const mounted: ReactTestRenderer[] = [];
afterEach(() => {
  mounted.splice(0).forEach(renderer => { try { act(() => renderer.unmount()); } catch { /* already unmounted */ } });
  jest.useRealTimers();
  focusManager.setFocused(undefined);
});

describe('useServiceAutoRefresh', () => {
  const mount = (refresh: jest.Mock, opts?: Opts) => {
    let renderer!: ReactTestRenderer;
    act(() => { renderer = create(<Probe refresh={refresh} opts={opts} />); });
    mounted.push(renderer);
    return renderer;
  };

  it('does not refetch on first focus (the screen just loaded), only when it regains focus', async () => {
    const refresh = jest.fn();
    const renderer = mount(refresh, { intervalMs: null });
    await flush();
    expect(refresh).not.toHaveBeenCalled();

    mockFocused = false;
    act(() => renderer.update(<Probe refresh={refresh} opts={{ intervalMs: null }} />));
    mockFocused = true;
    act(() => renderer.update(<Probe refresh={refresh} opts={{ intervalMs: null }} />));
    await flush();
    expect(refresh).toHaveBeenCalledWith('focus');
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('refreshes on first focus when asked to', async () => {
    const refresh = jest.fn();
    mount(refresh, { intervalMs: null, refreshOnMount: true });
    await flush();
    expect(refresh).toHaveBeenCalledWith('focus');
  });

  it('refreshes when the app returns to the foreground and when the network comes back', async () => {
    const refresh = jest.fn();
    mount(refresh, { intervalMs: null });
    act(() => { focusManager.setFocused(false); });
    act(() => { focusManager.setFocused(true); });
    await flush();
    expect(refresh).toHaveBeenLastCalledWith('foreground');

    network(false);
    network(true);
    await flush();
    expect(refresh).toHaveBeenLastCalledWith('reconnect');
    expect(refresh).toHaveBeenCalledTimes(2);
  });

  it('polls only while the screen is focused, the app active and the device online', async () => {
    const refresh = jest.fn();
    const renderer = mount(refresh, { intervalMs: 30_000 });
    act(() => { jest.advanceTimersByTime(30_000); });
    await flush();
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(refresh).toHaveBeenLastCalledWith('poll');

    // Background: no polling.
    act(() => { focusManager.setFocused(false); });
    act(() => { jest.advanceTimersByTime(90_000); });
    await flush();
    expect(refresh).toHaveBeenCalledTimes(1);
    act(() => { focusManager.setFocused(true); }); // foreground refresh
    await flush();
    expect(refresh).toHaveBeenCalledTimes(2);

    // Offline: no polling.
    network(false);
    act(() => { jest.advanceTimersByTime(60_000); });
    await flush();
    expect(refresh).toHaveBeenCalledTimes(2);
    network(true); // reconnect refresh
    await flush();
    expect(refresh).toHaveBeenCalledTimes(3);

    // Another screen on top: the timer stops.
    mockFocused = false;
    act(() => renderer.update(<Probe refresh={refresh} opts={{ intervalMs: 30_000 }} />));
    act(() => { jest.advanceTimersByTime(120_000); });
    await flush();
    expect(refresh).toHaveBeenCalledTimes(3);
  });

  it('never overlaps refreshes and stops everything on unmount', async () => {
    let finish!: () => void;
    const refresh = jest.fn(() => new Promise<void>(resolve => { finish = resolve; }));
    const renderer = mount(refresh, { intervalMs: 30_000 });
    act(() => { jest.advanceTimersByTime(30_000); });
    await flush();
    act(() => { jest.advanceTimersByTime(30_000); focusManager.setFocused(false); focusManager.setFocused(true); });
    await flush();
    expect(refresh).toHaveBeenCalledTimes(1); // still running: later triggers are dropped
    await act(async () => { finish(); });
    act(() => { jest.advanceTimersByTime(30_000); });
    await flush();
    expect(refresh).toHaveBeenCalledTimes(2);
    await act(async () => { finish(); });

    act(() => renderer.unmount());
    expect(mockNetListeners).toHaveLength(0);
    act(() => { jest.advanceTimersByTime(120_000); focusManager.setFocused(false); focusManager.setFocused(true); });
    await flush();
    expect(refresh).toHaveBeenCalledTimes(2);
  });

  it('does nothing while disabled (payment, upload or another sensitive step)', async () => {
    const refresh = jest.fn();
    mount(refresh, { intervalMs: 30_000, enabled: false });
    act(() => { jest.advanceTimersByTime(120_000); focusManager.setFocused(false); focusManager.setFocused(true); });
    network(false);
    network(true);
    await flush();
    expect(refresh).not.toHaveBeenCalled();
  });
});

describe('useServiceDetails refresh', () => {
  const SERVICE_ID = Number((panRaw.data ?? panRaw).service.id);
  let result: any;
  function Details({ id }: { id: number }) {
    result = useServiceDetails(id);
    return null;
  }
  const load = async () => {
    invalidateCachedService(SERVICE_ID);
    mockGetServiceDetails.mockResolvedValueOnce(panRaw);
    let renderer!: ReactTestRenderer;
    act(() => { renderer = create(<Details id={SERVICE_ID} />); });
    mounted.push(renderer);
    await act(async () => { await Promise.resolve(); });
    act(() => { jest.runAllTimers(); }); // InteractionManager
    await flush();
    return renderer;
  };
  const withName = (name: string) => {
    const copy = JSON.parse(JSON.stringify(panRaw));
    (copy.data ?? copy).service.name = name;
    return copy;
  };

  it('shows the newly published data without a loader', async () => {
    await load();
    const first = result.data;
    expect(first).toBeTruthy();
    mockGetServiceDetails.mockResolvedValueOnce(withName('PAN Card Services (updated)'));
    await act(async () => { await result.refresh(); });
    expect(result.loading).toBe(false);
    expect(result.data.service.name).toBe('PAN Card Services (updated)');
  });

  it('keeps the same object when nothing changed, and the last good data when a refresh fails', async () => {
    await load();
    const first = result.data;
    mockGetServiceDetails.mockResolvedValueOnce(JSON.parse(JSON.stringify(panRaw)));
    await act(async () => { await result.refresh(); });
    expect(result.data).toBe(first);

    mockGetServiceDetails.mockRejectedValueOnce(Object.assign(new Error('Network Error'), { code: 'ERR_NETWORK' }));
    await act(async () => { await result.refresh(); });
    expect(result.data).toBe(first);
    expect(result.error).toBeNull();
  });

  it('reports a service that was unpublished (404)', async () => {
    await load();
    mockGetServiceDetails.mockRejectedValueOnce({ response: { status: 404 } });
    await act(async () => { await result.refresh(); });
    expect(result.data).toBeNull();
    expect(result.error).toBe(SERVICE_UNAVAILABLE_MESSAGE);
  });

  it('shares one request between concurrent refreshes (focus + foreground + poll)', async () => {
    await load();
    let resolveRequest!: (value: unknown) => void;
    mockGetServiceDetails.mockImplementationOnce(() => new Promise(resolve => { resolveRequest = resolve; }));
    let a!: Promise<void>;
    let b!: Promise<void>;
    act(() => { a = result.refresh(); b = result.refresh(); });
    resolveRequest(withName('Once'));
    await act(async () => { await Promise.all([a, b]); });
    expect(mockGetServiceDetails).toHaveBeenCalledTimes(2); // initial load + one refresh
    expect(result.data.service.name).toBe('Once');
  });
});
