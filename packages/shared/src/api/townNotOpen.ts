/** Phase 35.1: sent with a 422 TOWN_NOT_OPEN fare check, for the "coming soon" screen. */
export interface TownNotOpen {
  name: string;
  status: 'SETUP' | 'PAUSED';
  hotline_phone: string | null;
  /** Phase 35.2: this passenger already asked to be told when it opens. */
  waiting: boolean;
}

/** The town from a TOWN_NOT_OPEN error, or null for any other error. */
export function townNotOpen(error: unknown): TownNotOpen | null {
  const data = (error as { response?: { data?: { reason?: string; town?: TownNotOpen } } } | null)?.response?.data;
  return data?.reason === 'TOWN_NOT_OPEN' && data.town ? data.town : null;
}
