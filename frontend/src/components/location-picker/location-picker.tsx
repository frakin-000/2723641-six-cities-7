import { Icon, Marker } from 'leaflet';
import { useRef, useEffect } from 'react';

import type { Location } from '../../types/types';

import { MARKER_OPTIONS, URL_MARKER_DEFAULT, ZOOM } from '../../const';
import useMap from '../../hooks/use-map';

type LocationPickerProps = {
  onChange: ({ lat, lng }: { lat: number; lng: number }) => void;
  location: Location;
};

const MARKER_ICON = new Icon({
  ...MARKER_OPTIONS,
  iconUrl: URL_MARKER_DEFAULT,
});

const LocationPicker = ({ onChange, location }: LocationPickerProps) => {
  const mapRef = useRef<HTMLElement | null>(null);
  const map = useMap(mapRef);

  useEffect(() => {
    if (!map) {
      return;
    }
    map.setView(
      {
        lat: location.latitude,
        lng: location.longitude,
      },
      ZOOM
    );

    const marker = new Marker(
      {
        lat: location.latitude,
        lng: location.longitude,
      },
      {
        draggable: true,
        icon: MARKER_ICON,
      }
    );

    const handleMarkerMoveEnd = () => { onChange(marker.getLatLng()); };
    marker.on('moveend', handleMarkerMoveEnd);

    marker.addTo(map);

    return () => {
      marker.off('moveend', handleMarkerMoveEnd);
      map.removeLayer(marker);
    };
  }, [map, location, onChange]);

  return <section className="location-picker__map" ref={mapRef}></section>;
};

export default LocationPicker;
