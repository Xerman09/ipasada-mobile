import { useEffect, useRef, useState } from 'react';

import { getEcho } from './echo';

export type LiveState = 'connecting' | 'connected' | 'unavailable' | 'disconnected';

/**
 * Listens to one event on a private Reverb channel while the component is mounted.
 * `channel` is the name without the "private-" prefix, e.g. `driver.${user.id}`.
 * Pass null to stay unsubscribed (for example before sign-in).
 */
export function useChannel<T = unknown>(channel: string | null, event: string, onEvent: (payload: T) => void) {
  const handler = useRef(onEvent);
  // Keep the latest callback without re-subscribing to the channel.
  useEffect(() => {
    handler.current = onEvent;
  });

  useEffect(() => {
    if (!channel) return;
    const echo = getEcho();
    // broadcastAs() names arrive with a leading dot in Echo.
    echo.private(channel).listen(`.${event}`, (payload: T) => handler.current(payload));

    return () => {
      echo.leave(channel);
    };
  }, [channel, event]);
}

/** The live WebSocket connection state, for a small "Live" indicator. */
export function useLiveConnection(): LiveState {
  const [state, setState] = useState<LiveState>('connecting');

  useEffect(() => {
    const pusher = (getEcho().connector as { pusher?: { connection: any } }).pusher;
    if (!pusher) return;
    const update = () => {
      const s = pusher.connection.state as string;
      setState(s === 'connected' ? 'connected' : s === 'unavailable' || s === 'failed' ? 'unavailable' : s === 'disconnected' ? 'disconnected' : 'connecting');
    };
    update();
    pusher.connection.bind('state_change', update);

    return () => pusher.connection.unbind('state_change', update);
  }, []);

  return state;
}
