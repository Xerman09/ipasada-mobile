import Echo from 'laravel-echo';
import Pusher from 'pusher-js';

import { getConfig } from '../config';
import { apiClient } from './apiClient';

let echo: Echo<'reverb'> | null = null;

/**
 * Laravel Echo client for Laravel Reverb. Private channels are authorized
 * through the backend's /api/broadcasting/auth using the Sanctum token.
 */
export function getEcho(): Echo<'reverb'> {
  if (echo) return echo;

  const { reverb, apiUrl } = getConfig();

  echo = new Echo({
    broadcaster: 'reverb',
    Pusher,
    key: reverb.key,
    wsHost: reverb.host,
    wsPort: reverb.port,
    wssPort: reverb.port,
    forceTLS: reverb.scheme === 'https',
    enabledTransports: ['ws', 'wss'],
    authorizer: (channel: { name: string }) => ({
      authorize: (socketId: string, callback: (error: Error | null, data: any) => void) => {
        apiClient
          .post(apiUrl.replace(/\/api\/v1\/?$/, '') + '/api/broadcasting/auth', {
            socket_id: socketId,
            channel_name: channel.name,
          })
          .then((res) => callback(null, res.data))
          .catch((err) => callback(err, null));
      },
    }),
  });

  return echo;
}

export function disconnectEcho() {
  echo?.disconnect();
  echo = null;
}
