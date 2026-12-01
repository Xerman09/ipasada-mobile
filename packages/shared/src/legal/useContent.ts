import { useQuery } from '@tanstack/react-query';

import { contentApi } from '../api';
import { type LegalDocId, type LegalDocument, LEGAL_DOCUMENTS } from './documents';

/**
 * The Terms or Privacy Policy as published in the portal, or the text this app shipped with
 * while it loads, when offline, or before anything is published.
 */
export function useLegalDocument(id: LegalDocId): LegalDocument {
  const query = useQuery({ queryKey: ['legal', id], queryFn: () => contentApi.legal(id), staleTime: 60 * 60_000, retry: 1 });

  return query.data ?? LEGAL_DOCUMENTS[id];
}

/** Help center questions from the portal, or the ones this app shipped with. */
export function useHelpFaqs(app: 'passenger' | 'driver', fallback: { q: string; a: string }[]): { q: string; a: string }[] {
  const query = useQuery({ queryKey: ['faqs', app], queryFn: () => contentApi.faqs(app), staleTime: 30 * 60_000, retry: 1 });

  return query.data?.length ? query.data : fallback;
}
