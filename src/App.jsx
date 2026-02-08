import React, { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import { useJsApiLoader } from '@react-google-maps/api';
import BaseMap from './components/Map/BaseMap';
import PointEditor from './components/Map/PointEditor';
import ObstacleCard from './components/ObstacleInfo/ObstacleCard';
import PlaceAutocomplete from './components/Map/PlaceAutocomplete';
import AxleLoadCalculator from './components/AxleLoadCalculator';
import { generateLogisticsPoints, POINT_TYPES } from './utils/mockData';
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

  if (!isLoaded) {
    return <div className="flex h-screen items-center justify-center bg-gray-100">Загрузка карт...</div>;
  }

  return (
    <div className="relative w-screen h-screen bg-gray-100 font-sans overflow-hidden">
      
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

      {/* ЛЕВАЯ ПАНЕЛЬ (Google Maps Style) */}
      <div className={`absolute top-0 left-0 h-full z-10 transition-all duration-300 ease-in-out flex flex-col ${isSidebarCollapsed ? 'w-0' : 'w-[400px]'} bg-white shadow-xl`}>
         
         {/* Кнопка скрытия/показа панели */}
         <button 
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            className="absolute top-1/2 -right-6 w-6 h-12 bg-white rounded-r-md shadow-md flex items-center justify-center text-gray-500 hover:text-gray-800 z-20 border-y border-r border-gray-200"
         >
            {isSidebarCollapsed ? '›' : '‹'}
         </button>

         <div className={`flex flex-col h-full ${isSidebarCollapsed ? 'hidden' : 'flex'}`}>
            
            {/* Хедер / Поиск */}
            <div className="p-4 border-b shadow-sm z-20 bg-white">
               <div className="flex gap-2 mb-4">
                  <button onClick={()=>{setMode('nav'); setVisiblePoints([]);}} className={`flex-1 py-2 rounded-full font-bold text-sm transition-colors ${mode==='nav'?'bg-blue-600 text-white shadow-md':'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>Маршрут</button>
                  <button onClick={()=>{setMode('edit'); setRouteRequest(null); setDirections(null); setVisiblePoints([]);}} className={`flex-1 py-2 rounded-full font-bold text-sm transition-colors ${mode==='edit'?'bg-green-600 text-white shadow-md':'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>Редактор</button>
               </div>

               {mode === 'nav' && (
                   <div className="space-y-2">
                       <div className="relative">
                          <PlaceAutocomplete 
                            placeholder="Откуда" 
                            defaultValue={inputs.origin}
                            onPlaceSelect={(place) => handlePlaceSelect('origin', place)}
                            className="w-full p-3 bg-gray-100 rounded-lg border-none focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                          />
                       </div>
                       <div className="relative">
                          <PlaceAutocomplete 
                            placeholder="Куда" 
                            defaultValue={inputs.destination}
                            onPlaceSelect={(place) => handlePlaceSelect('destination', place)}
                            className="w-full p-3 bg-gray-100 rounded-lg border-none focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                          />
                       </div>
                       <button onClick={handleCalculate} className="w-full bg-blue-600 text-white py-3 rounded-full font-bold hover:bg-blue-700 shadow-md transition-transform active:scale-95">
                          Построить маршрут
                       </button>
                   </div>
               )}
            </div>

            {/* Список объектов */}
            <div className="flex-1 overflow-y-auto p-2 bg-gray-50">
               {directions && (
                  <div className="mb-4 p-4 bg-blue-50 rounded-xl border border-blue-100">
                     <div className="text-lg font-bold text-blue-900">{directions.routes[0].legs[0].duration.text}</div>
                     <div className="text-sm text-blue-700">{directions.routes[0].legs[0].distance.text}</div>
                  </div>
               )}

               <div className="px-2 py-2 text-xs font-bold text-gray-500 uppercase">
                  {visiblePoints.length > 0 ? `Найденные объекты (${visiblePoints.length})` : 'Объекты на карте'}
               </div>
               
               <div className="space-y-2">
                  {visiblePoints.map(p => {
                      const isActive = selectedPoint?.id === p.id || editingPoint?.id === p.id;
                      return (
                        <div key={p.id} onClick={()=>handleMarkerClick(p)} className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${isActive ? 'bg-white border-blue-500 shadow-md ring-1 ring-blue-500' : 'bg-white border-transparent shadow-sm hover:shadow-md'}`}>
                            <span className="text-2xl">{POINT_TYPES[p.type]?.icon}</span>
                            <div className="flex-1 min-w-0">
                                <div className="font-bold text-sm truncate text-gray-800">{p.title || 'Точка'}</div>
                                <div className="text-xs text-gray-500">{POINT_TYPES[p.type]?.label}</div>
                            </div>
                        </div>
                      );
                  })}
                  {visiblePoints.length === 0 && (
                     <div className="text-center py-10 text-gray-400">
                        <div className="text-4xl mb-2">🗺️</div>
                        <div className="text-sm">Нет объектов в этой области</div>
                     </div>
                  )}
               </div>
            </div>

            {/* Футер панели */}
            <div className="p-4 border-t bg-white">
               <button 
                  onClick={() => setShowVehicleStatus(true)}
                  className="w-full flex items-center justify-center gap-2 py-3 bg-gray-800 text-white rounded-xl font-bold hover:bg-gray-900 transition-colors shadow-lg"
               >
                  <span>🚛</span> Состояние ТС
               </button>
            </div>
         </div>
      </div>

      {/* МОДАЛКА РЕДАКТОРА */}
      {editingPoint && (
         <div className="absolute top-4 right-4 z-50 pointer-events-auto">
            <PointEditor 
               point={editingPoint} 
               isNew={editingPoint.isNew}
               onUpdate={(updated) => { setEditingPoint(updated); setVisiblePoints(prev => prev.map(p => p.id === updated.id ? updated : p)); }}
               onSave={savePoint} 
               onCancel={() => setEditingPoint(null)} 
               onDelete={deletePoint}
            />
         </div>
      )}

      {/* ИНФО КАРТОЧКА */}
      {selectedPoint && !editingPoint && (
         <div className="absolute top-4 right-4 z-20 pointer-events-auto w-96">
            <ObstacleCard data={selectedPoint} onClose={() => setSelectedPoint(null)} />
            <button onClick={() => { setMode('edit'); setEditingPoint(selectedPoint); setSelectedPoint(null); }} className="mt-2 w-full bg-white text-gray-700 py-2 rounded shadow font-bold hover:bg-gray-50">✏️ Редактировать</button>
         </div>
      )}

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