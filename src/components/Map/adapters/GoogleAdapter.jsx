import React, { useState, useCallback, useEffect, useRef, useImperativeHandle, forwardRef } from 'react';
import { GoogleMap, useJsApiLoader, DirectionsService, DirectionsRenderer } from '@react-google-maps/api';
// Проверьте, что путь к mockData правильный относительно этого файла
import { POINT_TYPES } from '../../../utils/mockData';

const containerStyle = { width: '100%', height: '100%' };
const defaultCenter = { lat: 43.2389, lng: 76.8897 }; // Алматы
const LIBRARIES = ['places', 'marker']; // Библиотеки Google

// --- КОМПОНЕНТ ПРОДВИНУТОГО МАРКЕРА ---
const AdvancedMarker = ({ map, point, onClick, isSelected, isDraggable, onDragEnd }) => {
  const markerRef = useRef(null);

  useEffect(() => {
    if (!map) return;

    // Конфигурация типа (цвет, иконка)
    const typeConfig = POINT_TYPES[point.type] || POINT_TYPES.pothole;
    const color = typeConfig.color;
    
    // 1. Создаем HTML-контейнер
    const div = document.createElement('div');
    
    // Стили
    const scale = isSelected ? 1.3 : 1; 
    const zIndex = isSelected ? 100 : 10; 
    const cursor = isDraggable ? 'grab' : 'pointer';
    const dropShadow = isSelected 
      ? 'drop-shadow(0px 8px 5px rgba(0,0,0,0.4))' 
      : 'drop-shadow(0px 3px 2px rgba(0,0,0,0.3))';

    // Вставляем SVG (Векторный пин)
    div.innerHTML = `
      <div class="marker-pin" style="
        transform: scale(${scale}); 
        transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1); 
        cursor: ${cursor}; 
        position: relative; 
        filter: ${dropShadow};
        pointer-events: auto; /* ВАЖНО ДЛЯ КЛИКА */
      ">
        <svg width="40" height="50" viewBox="0 0 40 50" fill="none" xmlns="http://www.w3.org/2000/svg">
           <path d="M20 0C8.954 0 0 8.954 0 20C0 35 20 50 20 50C20 50 40 35 40 20C40 8.954 31.046 0 20 0Z" fill="${color}"/>
           <circle cx="20" cy="20" r="14" fill="white"/>
           <path transform="translate(8, 8) scale(1)" d="${typeConfig.path}" fill="${color}"/>
        </svg>
        ${isDraggable ? `
          <div style="
            position: absolute; top: -5px; right: -5px; 
            background: white; border-radius: 50%; width: 18px; height: 18px; 
            display: flex; align-items: center; justify-content: center; 
            box-shadow: 0 1px 3px rgba(0,0,0,0.3); font-size: 10px;
          ">✋</div>
        ` : ''}
      </div>
    `;

    // 2. Инициализация AdvancedMarkerElement
    const marker = new google.maps.marker.AdvancedMarkerElement({
      map,
      position: { lat: point.lat, lng: point.lng },
      title: point.title,
      content: div,
      zIndex: zIndex,
      gmpDraggable: isDraggable, // Включаем Drag & Drop
    });

    // 3. Обработка событий
    
    // ВАЖНО: Вешаем клик прямо на DOM-элемент для надежности
    if (onClick) {
      div.addEventListener('click', (e) => {
        e.stopPropagation(); // Останавливаем всплытие, чтобы не сработал клик по карте
        onClick();
      });
    }

    // Слушаем окончание перетаскивания (это событие самого маркера)
    if (isDraggable && onDragEnd) {
      marker.addListener('dragend', (e) => {
        onDragEnd({ lat: e.latLng.lat(), lng: e.latLng.lng() });
      });
    }

    markerRef.current = marker;

    // Очистка
    return () => {
      marker.map = null;
    };
  }, [map, point.type, point.lat, point.lng, isSelected, isDraggable, onClick, onDragEnd]);

  return null;
};

// --- ГЛАВНЫЙ АДАПТЕР ---
const GoogleAdapter = forwardRef(({ 
  points, 
  onPointClick, 
  onMapClickWithAddress, 
  routeConfig, 
  onRoutesFound,
  editingPointId, 
  onPointDragEnd,
  onMapIdle // Проп для отслеживания остановки карты (подгрузка точек)
}, ref) => {
  
  const { isLoaded } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: "AIzaSyDn_roV4PwWmm2C40B_4sUDd2tCH9YhJGc", // <--- ВСТАВЬТЕ СВОЙ API КЛЮЧ
    language: 'ru',
    libraries: LIBRARIES
  });

  const mapRef = useRef(null);
  const [directionsResponse, setDirectionsResponse] = useState(null);

  // Экспорт методов для родителя
  useImperativeHandle(ref, () => ({
    panTo: (lat, lng) => {
      mapRef.current?.panTo({ lat, lng });
      mapRef.current?.setZoom(16);
    },
    getBounds: () => {
      return mapRef.current?.getBounds();
    }
  }));

  // Клик по карте (Геокодинг)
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

  // Обработка маршрута
  const handleDirectionsCallback = useCallback((res) => {
    if (res !== null && res.status === 'OK') {
      setDirectionsResponse(res);
      if (onRoutesFound) onRoutesFound(res.routes);
    }
  }, [onRoutesFound]);

  // Сброс маршрута
  useEffect(() => {
    if (!routeConfig?.origin && !routeConfig?.destination) {
      setDirectionsResponse(null);
    }
  }, [routeConfig]);

  if (!isLoaded) return (
    <div className="h-full w-full flex items-center justify-center bg-gray-100 text-gray-500 animate-pulse">
      Загрузка Google Maps...
    </div>
  );

  return (
    <GoogleMap
      mapContainerStyle={containerStyle}
      center={defaultCenter}
      zoom={12}
      onLoad={map => mapRef.current = map}
      onClick={handleMapClick}
      
      // Событие простоя карты (для подгрузки точек в области видимости)
      onIdle={() => {
        if (onMapIdle && mapRef.current) {
          onMapIdle(mapRef.current);
        }
      }}

      options={{
        mapId: "DEMO_MAP_ID", // <--- ОБЯЗАТЕЛЬНО ДЛЯ ADVANCED MARKERS
        disableDefaultUI: false,
        zoomControl: true,
        streetViewControl: false,
        mapTypeControl: false,
        fullscreenControl: false,
        clickableIcons: false // Отключаем клики по POI Google
      }}
    >
      {/* 1. Рендеринг точек */}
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

      {/* 2. Сервис маршрутов */}
      {routeConfig?.origin && routeConfig?.destination && !directionsResponse && (
        <DirectionsService
          options={{
            origin: routeConfig.origin,
            destination: routeConfig.destination,
            travelMode: 'DRIVING',
            provideRouteAlternatives: true,
          }}
          callback={handleDirectionsCallback}
        />
      )}

      {/* 3. Отрисовка линии маршрута */}
      {directionsResponse && (
        <DirectionsRenderer
          options={{
            directions: directionsResponse,
            draggable: true, // Позволяем менять маршрут
            suppressMarkers: false, // Оставляем стандартные A и B
            polylineOptions: {
              strokeColor: '#4285F4',
              strokeWeight: 6,
              strokeOpacity: 0.8
            }
          }}
        />
      )}
    </GoogleMap>
  );
});

export default GoogleAdapter;