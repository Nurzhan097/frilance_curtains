import React, { forwardRef } from 'react';
import GoogleAdapter from './adapters/GoogleAdapter';
import LeafletAdapter from './adapters/LeafletAdapter'; // Если есть

// Оборачиваем в forwardRef
const BaseMap = forwardRef((props, ref) => {
  // Передаем ref в GoogleAdapter
  if (props.provider === 'google') {
    return <GoogleAdapter ref={ref} {...props} />;
  }
  
  // Если используете Leaflet, ему тоже можно передать ref, если адаптер поддерживает
  return <LeafletAdapter {...props} />;
});

export default BaseMap;