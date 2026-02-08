import React, { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import { useJsApiLoader } from '@react-google-maps/api';
import BaseMap from './components/Map/BaseMap';
import PointEditor from './components/Map/PointEditor';
import ObstacleCard from './components/ObstacleInfo/ObstacleCard';
import AxleLoadCalculator from './components/AxleLoadCalculator';
import Sidebar from './components/Sidebar/Sidebar';
import { generateLogisticsPoints } from './utils/mockData';
import * as turf from '@turf/turf';

const LIBRARIES = ['places', 'marker'];

const App = () => {
  const { isLoaded } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY, // <--- Вставьте Ключ
    language: 'ru',
    libraries: LIBRARIES
  });

  // --- ДАННЫЕ ---
  const serverDatabase = useMemo(() => generateLogisticsPoints({ lat: 43.2389, lng: 76.8897 }, 100), []);
  const [allPoints, setAllPoints] = useState(serverDatabase);
  const [visiblePoints, setVisiblePoints] = useState([]);

  const [mode, setMode] = useState('nav'); 
  const [inputs, setInputs] = useState({ origin: '', destination: '' });
  const [routeRequest, setRouteRequest] = useState(null);
  const [directions, setDirections] = useState(null);
  
  const [selectedPoint, setSelectedPoint] = useState(null);
  const [editingPoint, setEditingPoint] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showVehicleStatus, setShowVehicleStatus] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  const mapRef = useRef();

  // --- ЛОГИКА ФИЛЬТРАЦИИ ---
  
  const filterPointsByRoute = useCallback((routePath) => {
    // В реальном проекте здесь нужен debounce, чтобы не спамить запросами
    setIsLoading(true);
    setTimeout(() => {
      const lineString = turf.lineString(routePath);
      const filtered = allPoints.filter(p => {
        const point = turf.point([p.lng, p.lat]);
        return turf.pointToLineDistance(point, lineString, { units: 'kilometers' }) < 0.2;
      });
      setVisiblePoints(filtered);
      setIsLoading(false);
    }, 300);
  }, [allPoints]);

  const filterPointsByBounds = useCallback((bounds) => {
     if (!bounds) return;
     const ne = bounds.getNorthEast();
     const sw = bounds.getSouthWest();
     
     const filtered = allPoints.filter(p => 
        p.lat <= ne.lat() && p.lat >= sw.lat() &&
        p.lng <= ne.lng() && p.lng >= sw.lng()
     );
     
     setVisiblePoints(prev => {
        // Оптимизация: если длина массива и ID не изменились, не обновляем стейт (предотвращает ререндер)
        if (prev.length === filtered.length && prev.every((p, i) => p.id === filtered[i].id)) {
            return prev;
        }

        const currentNew = prev.find(p => p.isNew);
        if (currentNew && !filtered.find(p => p.id === currentNew.id)) {
            return [...filtered, currentNew];
        }
        return filtered;
     });
  }, [allPoints]);

  // --- ОБРАБОТЧИКИ КАРТЫ ---

  const handleDirectionsChange = useCallback((newDirections) => {
    setDirections(newDirections);
    if (newDirections) {
      const route = newDirections.routes[0];
      const path = route.overview_path.map(p => [p.lng(), p.lat()]);
      filterPointsByRoute(path);
    }
  }, [filterPointsByRoute]);

  useEffect(() => {
    if (directions) {
      const route = directions.routes[0];
      if (route?.legs[0]?.start_address && route?.legs[0]?.end_address) {
        setInputs(prev => {
          if (prev.origin === route.legs[0].start_address && prev.destination === route.legs[0].end_address) {
              return prev; 
          }
          return {
             origin: route.legs[0].start_address,
             destination: route.legs[0].end_address
          };
       });
      }
    }
  }, [directions]);

  // ВАЖНО: Обернули в useCallback, чтобы не вызывать бесконечный цикл в onIdle
  const handleMapIdle = useCallback((map) => {
    if (mode === 'edit') {
       filterPointsByBounds(map.getBounds());
    }
  }, [mode, filterPointsByBounds]);

  const handleCalculate = () => {
    if (!inputs.origin || !inputs.destination) return;
    setVisiblePoints([]);
    setRouteRequest({ origin: inputs.origin, destination: inputs.destination, key: Date.now() });
    setDirections(null); // Важно сбросить старый маршрут
    setMode('nav');
    setSelectedPoint(null);
    setEditingPoint(null);
  };

  const handleMarkerClick = useCallback((point) => {
    mapRef.current?.panTo(point.lat, point.lng);
    if (mode === 'edit') {
      setEditingPoint(point);
      setSelectedPoint(null);
    } else {
      setSelectedPoint(point);
      setEditingPoint(null);
    }
  }, [mode]);

  const handleMapClickWithAddress = useCallback(({ address, location }) => {
    if (mode === 'edit') {
      const newPoint = {
        id: `new-${Date.now()}`,
        lat: location.lat, lng: location.lng,
        type: 'pothole', title: '', isNew: true
      };
      setEditingPoint(newPoint);
      setVisiblePoints(prev => [...prev, newPoint]);
    } else if (mode === 'nav' && !inputs.origin) {
       setInputs(p => ({...p, origin: address}));
    } else if (mode === 'nav' && inputs.origin) {
       setInputs(p => ({...p, destination: address}));
       // Сразу строим маршрут по клику
       setRouteRequest({origin: inputs.origin, destination: address, key: Date.now()});
       setDirections(null);
    }
  }, [mode, inputs.origin]);

  const handlePointDragEnd = useCallback((id, coords) => {
    setAllPoints(prev => prev.map(p => p.id === id ? { ...p, ...coords } : p));
    setVisiblePoints(prev => prev.map(p => p.id === id ? { ...p, ...coords } : p));
    if (editingPoint?.id === id) setEditingPoint(prev => ({ ...prev, ...coords }));
  }, [editingPoint]);

  const savePoint = (pointData) => {
    const { isNew, ...clean } = pointData;
    if (isNew) {
      setAllPoints(prev => [...prev, clean]);
      setVisiblePoints(prev => prev.map(p => p.id === clean.id ? clean : p));
    } else {
      setAllPoints(prev => prev.map(p => p.id === clean.id ? clean : p));
      setVisiblePoints(prev => prev.map(p => p.id === clean.id ? clean : p));
    }
    setEditingPoint(null);
    setSelectedPoint(clean);
    setMode('nav');
  };

  const deletePoint = (id) => {
    setAllPoints(prev => prev.filter(p => p.id !== id));
    setVisiblePoints(prev => prev.filter(p => p.id !== id));
    setEditingPoint(null);
  };

  const handlePlaceSelect = (type, place) => {
     if (place && place.formattedAddress) {
        setInputs(prev => ({...prev, [type]: place.formattedAddress}));
     }
  };

  const handleModeChange = (newMode) => {
    setMode(newMode);
    if (newMode === 'nav') {
      setVisiblePoints([]);
    } else {
      setRouteRequest(null);
      setDirections(null);
      setVisiblePoints([]);
    }
  };

  if (!isLoaded) {
    return <div className="flex h-screen items-center justify-center bg-gray-100">Загрузка карт...</div>;
  }

  return (
    <div className="w-screen h-screen bg-gray-100 font-sans">
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        mode={mode}
        onModeChange={handleModeChange}
        inputs={inputs}
        onPlaceSelect={handlePlaceSelect}
        onCalculate={handleCalculate}
        directions={directions}
        visiblePoints={visiblePoints}
        selectedPoint={selectedPoint}
        editingPoint={editingPoint}
        onMarkerClick={handleMarkerClick}
        onShowVehicleStatus={() => setShowVehicleStatus(true)}
      />

      {/* Кнопка скрытия/показа */}
      <button
        onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        className={`absolute top-4 z-20 w-10 h-10 bg-white rounded-full shadow-md flex items-center justify-center text-gray-600 hover:bg-gray-100 transition-all duration-300 ${
          !isSidebarCollapsed ? 'transform rotate-180' : ''
        }`}
        style={{ left: isSidebarCollapsed ? '1rem' : 'calc(400px + 1rem)' }}
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M12.293 5.293a1 1 0 011.414 1.414L9.414 12l4.293 4.293a1 1 0 01-1.414 1.414l-5-5a1 1 0 010-1.414l5-5z" clipRule="evenodd" />
        </svg>
      </button>

      <main className="h-full">
        <div className="relative w-full h-full">
          {/* КАРТА */}
          <div className="absolute inset-0">
            <BaseMap
              ref={mapRef}
              points={visiblePoints}
              routeRequest={routeRequest}
              directions={directions}
              onDirectionsChange={handleDirectionsChange}
              onPointClick={handleMarkerClick}
              onMapClickWithAddress={handleMapClickWithAddress}
              editingPointId={editingPoint?.id}
              onPointDragEnd={handlePointDragEnd}
              onMapIdle={handleMapIdle}
            />
          </div>

          {/* ИНДИКАТОР ЗАГРУЗКИ */}
          {isLoading && (
            <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 bg-white px-4 py-2 rounded-full shadow-lg z-50 flex items-center gap-2 text-xs font-bold text-gray-600 animate-fade-in-up">
              <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
              Загрузка...
            </div>
          )}

          {/* МОДАЛКА РЕДАКТОРА */}
          {editingPoint && (
            <div className="absolute top-4 right-4 z-50 pointer-events-auto">
              <PointEditor
                point={editingPoint}
                isNew={editingPoint.isNew}
                onUpdate={(updated) => {
                  setEditingPoint(updated);
                  setVisiblePoints((prev) =>
                    prev.map((p) => (p.id === updated.id ? updated : p))
                  );
                }}
                onSave={savePoint}
                onCancel={() => setEditingPoint(null)}
                onDelete={deletePoint}
              />
            </div>
          )}

          {/* ИНФО КАРТОЧКА */}
          {selectedPoint && !editingPoint && (
            <div className="absolute top-4 right-4 z-20 pointer-events-auto w-96">
              <ObstacleCard
                data={selectedPoint}
                onClose={() => setSelectedPoint(null)}
              />
              <button
                onClick={() => {
                  setMode('edit');
                  setEditingPoint(selectedPoint);
                  setSelectedPoint(null);
                }}
                className="mt-2 w-full bg-white text-gray-700 py-2 rounded shadow font-bold hover:bg-gray-50"
              >
                ✏️ Редактировать
              </button>
            </div>
          )}
        </div>
      </main>

      {/* МОДАЛКА СОСТОЯНИЯ ТС */}
      {showVehicleStatus && (
        <div className="absolute inset-0 z-[60] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-y-auto relative">
            <button
              onClick={() => setShowVehicleStatus(false)}
              className="absolute top-4 right-4 z-10 w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center text-gray-600 hover:bg-gray-200 font-bold text-xl"
            >
              &times;
            </button>
            <AxleLoadCalculator />
          </div>
        </div>
      )}
    </div>
  );
};

export default App;