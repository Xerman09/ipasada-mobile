import Echo from 'laravel-echo';
import Pusher from 'pusher-js';

import { env } from '../config/env';
import { apiClient } from './apiClient';

let echo: Echo<'reverb'> | null = null;

/**
 * Laravel Echo client for Laravel Reverb. Private channels are authorized
 * through the backend's /broadcasting/auth using the Sanctum token.
 */
export function getEcho(): Echo<'reverb'> {
  if (echo) return echo;

  echo = new Echo({
    broadcaster: 'reverb',
    Pusher,
    key: env.reverb.key,
    wsHost: env.reverb.host,
    wsPort: env.reverb.port,
    wssPort: env.reverb.port,
    forceTLS: env.reverb.scheme === 'https',
    enabledTransports: ['ws', 'wss'],
    authorizer: (channel: { name: string }) => ({
      authorize: (socketId: string, callback: (error: Error | null, data: any) => void) => {
        apiClient
          .post(env.apiUrl.replace(/\/api\/v1\/?$/, '') + '/api/broadcasting/auth', {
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
