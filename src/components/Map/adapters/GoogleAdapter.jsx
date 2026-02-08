// components/Map/adapters/GoogleAdapter.jsx
import React, { useCallback } from 'react';
import { GoogleMap, useJsApiLoader, Marker } from '@react-google-maps/api';

const containerStyle = {
  width: '100%',
  height: '100%'
};

const GoogleAdapter = ({ markers, onMarkerClick, center, zoom }) => {
  const { isLoaded } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: "YOUR_GOOGLE_API_KEY_HERE" // <-- Вставьте ключ
  });

  const onUnmount = useCallback(function callback(map) {
    // очистка при необходимости
  }, []);

  if (!isLoaded) return <div>Загрузка карт Google...</div>;

  return (
    <GoogleMap
      mapContainerStyle={containerStyle}
      center={center}
      zoom={zoom}
      onUnmount={onUnmount}
    >
      {markers.map((marker) => (
        <Marker
          key={marker.id}
          position={{ lat: marker.lat, lng: marker.lng }}
          onClick={() => onMarkerClick(marker)}
        />
      ))}
    </GoogleMap>
  );
};

export default GoogleAdapter;