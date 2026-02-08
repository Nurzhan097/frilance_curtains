// src/components/Map/adapters/LeafletAdapter.jsx
import React, { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet-routing-machine';
import 'leaflet-routing-machine/dist/leaflet-routing-machine.css';

// --- ИКОНКИ ---
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

// Кастомная иконка для препятствий (Красная)
const redIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

// --- КОНТРОЛЛЕР МАРШРУТА ---
const RoutingMachine = ({ start, end, onRouteFound }) => {
  const map = useMap();
  const routingControlRef = useRef(null);

  useEffect(() => {
    if (!map) return;

    // Если есть старый маршрут - удаляем его
    if (routingControlRef.current) {
      map.removeControl(routingControlRef.current);
      routingControlRef.current = null;
    }

    // Если координаты есть - строим новый
    if (start && end) {
      const routingControl = L.Routing.control({
        waypoints: [
          L.latLng(start.lat, start.lng),
          L.latLng(end.lat, end.lng)
        ],
        routeWhileDragging: false,
        show: false, // СКРЫВАЕМ стандартную текстовую панель
        addWaypoints: false, // Запрещаем добавлять точки перетаскиванием (для простоты)
        draggableWaypoints: false,
        fitSelectedRoutes: true,
        lineOptions: {
          styles: [{ color: '#3b82f6', opacity: 0.8, weight: 6 }] // Синий цвет Google Maps
        },
        createMarker: function() { return null; } // Не создаем дефолтные маркеры А и Б
      });

      routingControl.on('routesfound', function(e) {
        const routes = e.routes;
        const summary = routes[0].summary;
        const coordinates = routes[0].coordinates;
        
        // Возвращаем данные наверх в React
        onRouteFound(coordinates, summary);
      });

      routingControl.addTo(map);
      routingControlRef.current = routingControl;
    }

    // Очистка при размонтировании
    return () => {
      if (routingControlRef.current) {
        map.removeControl(routingControlRef.current);
      }
    };
  }, [map, start, end]);

  return null;
};

const LeafletAdapter = ({ markers, onMarkerClick, center, zoom, route }) => {
  return (
    <MapContainer 
      center={[center.lat, center.lng]} 
      zoom={zoom} 
      className="h-full w-full outline-none z-0"
      zoomControl={false}
    >
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

      {/* Отрисовка препятствий */}
      {markers.map((marker) => (
        <Marker 
          key={marker.id} 
          position={[marker.lat, marker.lng]}
          icon={redIcon} // Используем красный маркер для опасностей
          eventHandlers={{ click: () => onMarkerClick(marker) }}
        />
      ))}

      {/* Маркеры Старта и Финиша (Зеленый и Черный флаг) */}
      {route?.start && <Marker position={[route.start.lat, route.start.lng]} />}
      {route?.end && <Marker position={[route.end.lat, route.end.lng]} />}

      {/* Линия маршрута */}
      <RoutingMachine 
        start={route.start} 
        end={route.end} 
        onRouteFound={route.onRouteFound} 
      />
    </MapContainer>
  );
};

export default LeafletAdapter;