import type { ImageSourcePropType } from 'react-native';

import { useSeason, useSeasonStore } from './store';

interface SeasonArt {
  banner: ImageSourcePropType;
  garland: ImageSourcePropType;
  marker: ImageSourcePropType;
}

/** Pictures built into the app (scripts/season-art.py). Holy Week has none on purpose. */
const ART: Record<string, SeasonArt> = {
  NEW_YEAR: {
    banner: require('../../assets/seasons/new_year-banner.png'),
    garland: require('../../assets/seasons/new_year-garland.png'),
    marker: require('../../assets/seasons/new_year-marker.png'),
  },
  VALENTINES: {
    banner: require('../../assets/seasons/valentines-banner.png'),
    garland: require('../../assets/seasons/valentines-garland.png'),
    marker: require('../../assets/seasons/valentines-marker.png'),
  },
  SUMMER: {
    banner: require('../../assets/seasons/summer-banner.png'),
    garland: require('../../assets/seasons/summer-garland.png'),
    marker: require('../../assets/seasons/summer-marker.png'),
  },
  INDEPENDENCE: {
    banner: require('../../assets/seasons/independence-banner.png'),
    garland: require('../../assets/seasons/independence-garland.png'),
    marker: require('../../assets/seasons/independence-marker.png'),
  },
  RAINY: {
    banner: require('../../assets/seasons/rainy-banner.png'),
    garland: require('../../assets/seasons/rainy-garland.png'),
    marker: require('../../assets/seasons/rainy-marker.png'),
  },
  UNDAS: {
    banner: require('../../assets/seasons/undas-banner.png'),
    garland: require('../../assets/seasons/undas-garland.png'),
    marker: require('../../assets/seasons/undas-marker.png'),
  },
  CHRISTMAS: {
    banner: require('../../assets/seasons/christmas-banner.png'),
    garland: require('../../assets/seasons/christmas-garland.png'),
    marker: require('../../assets/seasons/christmas-marker.png'),
  },
  FIESTA: {
    banner: require('../../assets/seasons/fiesta-banner.png'),
    garland: require('../../assets/seasons/fiesta-garland.png'),
    marker: require('../../assets/seasons/fiesta-marker.png'),
  },
};

/** This season's pictures, or null: no season, data saver on, a plain season, or a look newer than this app. */
export function useSeasonArt(): SeasonArt | null {
  const season = useSeason();
  const pictures = useSeasonStore((s) => s.pictures);
  return season && pictures ? (ART[season.look] ?? null) : null;
}
