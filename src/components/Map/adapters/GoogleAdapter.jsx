import React, { useState, useCallback, useEffect, useRef, useImperativeHandle, forwardRef, useMemo } from 'react';
import { GoogleMap, DirectionsService, DirectionsRenderer } from '@react-google-maps/api';
import { POINT_TYPES } from '../../../utils/mockData';

const containerStyle = { width: '100%', height: '100%' };
const defaultCenter = { lat: 43.2389, lng: 76.8897 };

// --- AdvancedMarker (Без изменений) ---
const AdvancedMarker = ({ map, point, onClick, isSelected, isDraggable, onDragEnd }) => {
  const markerRef = useRef(null);

  useEffect(() => {
    if (!map) return;
    const typeConfig = POINT_TYPES[point.type] || POINT_TYPES.pothole;
    const color = typeConfig.color;
    const div = document.createElement('div');
    const scale = isSelected ? 1.3 : 1; 
    const zIndex = isSelected ? 100 : 10; 
    const cursor = isDraggable ? 'grab' : 'pointer';
    const dropShadow = isSelected ? 'drop-shadow(0px 8px 5px rgba(0,0,0,0.4))' : 'drop-shadow(0px 3px 2px rgba(0,0,0,0.3))';

    div.innerHTML = `
      <div class="marker-pin" style="transform: scale(${scale}); transition: transform 0.2s; cursor: ${cursor}; position: relative; filter: ${dropShadow}; pointer-events: auto;">
        <svg width="40" height="50" viewBox="0 0 40 50" fill="none" xmlns="http://www.w3.org/2000/svg">
           <path d="M20 0C8.954 0 0 8.954 0 20C0 35 20 50 20 50C20 50 40 35 40 20C40 8.954 31.046 0 20 0Z" fill="${color}"/>
           <circle cx="20" cy="20" r="14" fill="white"/>
           <path transform="translate(8, 8) scale(1)" d="${typeConfig.path}" fill="${color}"/>
        </svg>
        ${isDraggable ? '<div style="position: absolute; top: -5px; right: -5px; background: white; border-radius: 50%; width: 18px; height: 18px; display: flex; align-items: center; justify-content: center; box-shadow: 0 1px 3px rgba(0,0,0,0.3); font-size: 10px;">✋</div>' : ''}
      </div>
    `;

    const marker = new google.maps.marker.AdvancedMarkerElement({
      map,
      position: { lat: point.lat, lng: point.lng },
      title: point.title,
      content: div,
      zIndex: zIndex,
      gmpDraggable: isDraggable,
    });

    if (onClick) {
      div.addEventListener('click', (e) => {
        e.stopPropagation();
        onClick();
      });
    }

    if (isDraggable && onDragEnd) {
      marker.addListener('dragend', (e) => {
        onDragEnd({ lat: e.latLng.lat(), lng: e.latLng.lng() });
      });
    }

    markerRef.current = marker;
    return () => { marker.map = null; };
  }, [map, point.type, point.lat, point.lng, isSelected, isDraggable, onClick, onDragEnd]);

  return null;
};

// --- ГЛАВНЫЙ АДАПТЕР ---
const GoogleAdapter = forwardRef(({ 
  points, 
  onPointClick, 
  onMapClickWithAddress, 
  routeRequest,
  directions,
  onDirectionsChange,
  editingPointId, 
  onPointDragEnd,
  onMapIdle 
}, ref) => {
  
  const mapRef = useRef(null);
  const directionsRendererRef = useRef(null);

  useImperativeHandle(ref, () => ({
    panTo: (lat, lng) => {
      mapRef.current?.panTo({ lat, lng });
      mapRef.current?.setZoom(16);
    },
    getBounds: () => mapRef.current?.getBounds()
  }));

  const handleMapClick = useCallback((e) => {
    if (!onMapClickWithAddress) return;
    const lat = e.latLng.lat();
    const lng = e.latLng.lng();
    
    const geocoder = new window.google.maps.Geocoder();
    geocoder.geocode({ location: { lat, lng } }, (results, status) => {
      const address = (status === 'OK' && results[0]) 
        ? results[0].formatted_address 
        : `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
        
      onMapClickWithAddress({ address, location: { lat, lng } });
    });
  }, [onMapClickWithAddress]);

  const handleDirectionsCallback = useCallback((res) => {
    console.log('Directions Response:', res);
    console.log('Directions Status:', res?.status);
    if (res !== null && res.status === 'OK') {
      if (onDirectionsChange) onDirectionsChange(res);
    } else {
      // Handle error case, maybe clear the route
      if (onDirectionsChange) onDirectionsChange(null);
    }
  }, [onDirectionsChange]);

  const handleDirectionsChanged = useCallback(() => {
    if (directionsRendererRef.current) {
      const result = directionsRendererRef.current.getDirections();
      if (result && JSON.stringify(result) !== JSON.stringify(directions)) {
        onDirectionsChange(result);
      }
    }
  }, [onDirectionsChange, directions]);

  const mapOptions = useMemo(() => ({
    mapId: "DEMO_MAP_ID",
    disableDefaultUI: false,
    zoomControl: true,
    streetViewControl: false,
    mapTypeControl: false,
    fullscreenControl: false,
    clickableIcons: false
  }), []);

  return (
    <GoogleMap
      mapContainerStyle={containerStyle}
      center={defaultCenter}
      zoom={12}
      onLoad={map => mapRef.current = map}
      onClick={handleMapClick}
      
      onIdle={() => {
        if (onMapIdle && mapRef.current) {
          onMapIdle(mapRef.current);
        }
      }}

      options={mapOptions}
    >
      {points.map((point) => (
        <AdvancedMarker
          key={point.id}
          map={mapRef.current}
          point={point}
          isSelected={editingPointId === point.id} 
          isDraggable={editingPointId === point.id} 
          onDragEnd={(newCoords) => onPointDragEnd && onPointDragEnd(point.id, newCoords)}
          onClick={() => onPointClick && onPointClick(point)}
        />
      ))}

      {routeRequest?.origin && routeRequest?.destination && !directions && (
        <DirectionsService
          options={{
            origin: routeRequest.origin,
            destination: routeRequest.destination,
            travelMode: 'DRIVING',
            provideRouteAlternatives: true,
          }}
          callback={handleDirectionsCallback}
        />
      )}

      {directions && (
        <DirectionsRenderer
          onLoad={(r) => directionsRendererRef.current = r}
          options={{
            directions: directions,
            draggable: true,
            suppressMarkers: false,
            polylineOptions: {
              strokeColor: '#4285F4',
              strokeWeight: 6,
              strokeOpacity: 0.8
            }
          }}
          onDirectionsChanged={handleDirectionsChanged}
        />
      )}
    </GoogleMap>
  );
});

export default GoogleAdapter;