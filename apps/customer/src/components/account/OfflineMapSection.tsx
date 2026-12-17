import { useMyTown } from '@itrike/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator } from 'react-native';

import { useT } from '../../i18n';
import { canSaveMap, removeTownMap, saveTownMap, savedTownMap } from '../map/mapTiles';
import { Row, Section } from './AccountUI';

const mb = (bytes: number) => `${(bytes / 1_048_576).toFixed(bytes < 10_485_760 ? 1 : 0)} MB`;

/**
 * Phase 40.2: Settings → Map without signal. Saves the town's map on the phone (best on Wi-Fi),
 * so booking and the trip still show a map where the signal drops. Hidden when the build has
 * no tile server that allows saving.
 */
export function OfflineMapSection() {
  const t = useT();
  const queryClient = useQueryClient();
  const town = useMyTown({ useLocation: true });
  const saved = useQuery({ queryKey: ['saved-town-map'], queryFn: savedTownMap, enabled: canSaveMap });
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState(false);
  const stop = useRef(false);
  useEffect(
    () => () => {
      stop.current = true; // leaving the screen stops the download; what is saved stays
    },
    [],
  );

  if (!canSaveMap) return null;
  const here = town.data;

  const save = async () => {
    if (!here?.area) return;
    stop.current = false;
    setError(false);
    setProgress({ done: 0, total: 0 });
    try {
      await saveTownMap(here, (done, total) => setProgress({ done, total }), () => stop.current);
    } catch {
      setError(true);
    } finally {
      setProgress(null);
      void queryClient.invalidateQueries({ queryKey: ['saved-town-map'] });
    }
  };

  const remove = () => {
    removeTownMap();
    void queryClient.invalidateQueries({ queryKey: ['saved-town-map'] });
  };

  const info = saved.data;
  const busy = progress !== null;
  const footer = error ? t('offlineMap.error') : t('offlineMap.footer');

  return (
    <Section title={t('offlineMap.title')} footer={footer}>
      {busy ? (
        <Row
          icon="cloud-download-outline"
          title={t('offlineMap.saving')}
          subtitle={progress.total > 0 ? t('offlineMap.progress', { done: progress.done, total: progress.total }) : null}
          right={<ActivityIndicator />}
          last
        />
      ) : !here?.area ? (
        <Row icon="map-outline" title={t('offlineMap.save')} subtitle={town.isLoading ? null : t('offlineMap.noTown')} last />
      ) : (
        <>
          <Row
            icon="map-outline"
            title={info ? t('offlineMap.update', { town: here.name }) : t('offlineMap.saveTown', { town: here.name })}
            subtitle={info ? t('offlineMap.saved', { town: info.town, size: mb(info.bytes), date: new Date(info.savedAt).toLocaleDateString() }) : t('offlineMap.saveSub')}
            onPress={() => void save()}
            last={!info}
          />
          {info && <Row icon="trash-outline" title={t('offlineMap.remove')} onPress={remove} destructive last />}
        </>
      )}
    </Section>
  );
}
