import { useRef, useEffect } from 'react';
import { Icon, Marker } from 'leaflet';

import type { City, Location } from '../../types/types';

import useMap from '../../hooks/use-map';
import {
  CITY_LOCATIONS,
  MARKER_OPTIONS,
  URL_MARKER_CURRENT,
  URL_MARKER_DEFAULT,
  ZOOM
} from '../../const';

import 'leaflet/dist/leaflet.css';

type MapProps = {
  city: City;
  locations: (Location & { id?: string })[];
  activeOffer?: null | string;
  place?: 'cities' | 'property' | 'form';
};

const DEFAULT_MARKER_ICON = new Icon({
  ...MARKER_OPTIONS,
  iconUrl: URL_MARKER_DEFAULT,
});

const CURRENT_MARKER_ICON = new Icon({
  ...MARKER_OPTIONS,
  iconUrl: URL_MARKER_CURRENT,
});

const Map = ({
  city,
  locations,
  activeOffer,
  place = 'cities',
}: MapProps): JSX.Element => {
  const mapRef = useRef(null);
  const map = useMap(mapRef);

  useEffect(() => {
    const markers: Marker[] = [];

    if (map) {
      locations.forEach(({ id, latitude: lat, longitude: lng }) => {
        const marker = new Marker({
          lat,
          lng,
        });

        marker
          .setIcon(activeOffer === id ? CURRENT_MARKER_ICON : DEFAULT_MARKER_ICON)
          .addTo(map);

        markers.push(marker);
      });

      const { latitude: lat, longitude: lng } = CITY_LOCATIONS[city.name];
      map.setView({ lat, lng }, ZOOM);
    }

    return () => {
      if (map) {
        markers.forEach((marker) => {
          map.removeLayer(marker);
        });
      }
    };
  }, [map, city, locations, activeOffer]);

  return <section className={`${place}__map map`} ref={mapRef} />;
};

export default Map;
