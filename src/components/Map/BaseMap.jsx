// components/Map/BaseMap.jsx
import React from 'react';
import LeafletAdapter from './adapters/LeafletAdapter';
import GoogleAdapter from './adapters/GoogleAdapter';

const BaseMap = ({ provider, markers, onMarkerClick, center, zoom }) => {
  // Пропсы, которые мы передаем, одинаковы для обоих адаптеров!
  const commonProps = { markers, onMarkerClick, center, zoom };

  switch (provider) {
    case 'google':
      return <GoogleAdapter {...commonProps} />;
    case 'osm':
    default:
      return <LeafletAdapter {...commonProps} />;
  }
};

export default BaseMap;