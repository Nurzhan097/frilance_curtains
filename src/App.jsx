import React, { useState, useMemo, useRef, useCallback } from 'react';
import BaseMap from './components/Map/BaseMap';
import PointEditor from './components/Map/PointEditor';
import ObstacleCard from './components/ObstacleInfo/ObstacleCard';
import { generateLogisticsPoints, POINT_TYPES } from './utils/mockData';
import * as turf from '@turf/turf';

const App = () => {
  // 1. БОЛЬШАЯ БАЗА ДАННЫХ (Генерируем 200 точек для теста масштаба)
  const serverDatabase = useMemo(() => generateLogisticsPoints({ lat: 43.2389, lng: 76.8897 }, 200), []);
  
  const [visiblePoints, setVisiblePoints] = useState([]); 
  const [isLoading, setIsLoading] = useState(false);

  // Режимы
  const [mode, setMode] = useState('nav'); 
  const [selectedPoint, setSelectedPoint] = useState(null);
  const [editingPoint, setEditingPoint] = useState(null);

  // Маршрут
  const [inputs, setInputs] = useState({ origin: '', destination: '' });
  const [routeConfig, setRouteConfig] = useState({ origin: null, destination: null });
  const [routeStats, setRouteStats] = useState(null);

  const mapRef = useRef();

  // --- ЛОГИКА ЗАПРОСОВ К СЕРВЕРУ ---

  // 1. Загрузка по МАРШРУТУ (для Навигации)
  const fetchPointsForRoute = async (routePath) => {
    setIsLoading(true);
    await new Promise(r => setTimeout(r, 300)); // Имитация сети

    const lineString = turf.lineString(routePath);
    // Фильтр: 200м от дороги
    const points = serverDatabase.filter(p => {
      const point = turf.point([p.lng, p.lat]);
      return turf.pointToLineDistance(point, lineString, { units: 'kilometers' }) < 0.2;
    });
    
    setIsLoading(false);
    return points;
  };

  // 2. Загрузка по ОБЛАСТИ ВИДИМОСТИ (для Редактора)
  const fetchPointsInBounds = async (bounds) => {
    setIsLoading(true);
    await new Promise(r => setTimeout(r, 300)); // Имитация сети

    // Получаем углы карты
    const ne = bounds.getNorthEast(); // Северо-Восток
    const sw = bounds.getSouthWest(); // Юго-Запад

    // Фильтр: Точка попадает в прямоугольник экрана?
    const points = serverDatabase.filter(p => {
      return (
        p.lat <= ne.lat() && 
        p.lat >= sw.lat() && 
        p.lng <= ne.lng() && 
        p.lng >= sw.lng()
      );
    });

    setIsLoading(false);
    return points;
  };

  // --- ОБРАБОТЧИКИ СОБЫТИЙ КАРТЫ ---

  // Главный обработчик: Карта остановилась (после драга или зума)
  const handleMapIdle = useCallback(async (mapInstance) => {
    // Работаем ТОЛЬКО в режиме редактора
    if (mode === 'edit') {
      const bounds = mapInstance.getBounds();
      if (!bounds) return;

      const points = await fetchPointsInBounds(bounds);
      
      // ВАЖНО: Если мы сейчас редактируем/создаем точку, не потерять её при обновлении списка
      setVisiblePoints(prev => {
        // Оставляем новую точку, если она есть, и добавляем загруженные
        const currentNewPoint = prev.find(p => p.isNew);
        if (currentNewPoint) {
            // Убираем дубликаты (если сервер вернул точку, которая уже есть)
            const uniquePoints = points.filter(p => p.id !== currentNewPoint.id);
            return [...uniquePoints, currentNewPoint];
        }
        return points;
      });
    }
  }, [mode, serverDatabase]);

  // Смена режима
  const switchMode = (newMode) => {
    setMode(newMode);
    setRouteConfig({ origin: null, destination: null });
    setRouteStats(null);
    setInputs({ origin: '', destination: '' });
    setSelectedPoint(null);
    setEditingPoint(null);
    
    if (newMode === 'nav') {
      // В навигации очищаем карту (ждем маршрута)
      setVisiblePoints([]); 
    } else {
      // В редакторе триггерим загрузку (можно просто чуть сдвинуть карту или вызвать вручную, 
      // но onIdle сработает сам при первой отрисовке, если карта готова)
      // Для надежности можно получить текущие границы через ref, если нужно мгновенно
      if (mapRef.current) {
         // handleMapIdle запустится сам, так как React обновит состояние
      }
    }
  };

  // --- ОСТАЛЬНАЯ ЛОГИКА (Маршруты, Редактор) ---
  // (Оставляем как было в прошлом примере, показываю ключевые изменения)

  const handleCalculate = () => {
    if (!inputs.origin || !inputs.destination) return;
    setVisiblePoints([]); // Очистка
    setRouteConfig({ origin: inputs.origin, destination: inputs.destination, key: Date.now() });
    setMode('nav'); 
  };

  const handleRouteFound = useCallback(async (routes) => {
    const route = routes[0];
    if (!route) return;
    setRouteStats({ distance: route.legs[0].distance.text, duration: route.legs[0].duration.text });
    
    const path = route.overview_path.map(p => [p.lng(), p.lat()]);
    const points = await fetchPointsForRoute(path);
    setVisiblePoints(points);
  }, [serverDatabase]);

  // ... (функции handleMarkerClick, handlePointDragEnd, handlePointUpdate, savePoint и т.д. БЕЗ ИЗМЕНЕНИЙ) ...
  // Скопируйте их из предыдущего ответа, они полностью совместимы.
  const handleMarkerClick = (point) => { /*...*/ setSelectedPoint(point); mapRef.current?.panTo(point.lat, point.lng); };
  const handleMapClick = (coords) => {
      if (mode === 'edit') {
          const newPoint = { id: `new-${Date.now()}`, lat: coords.lat, lng: coords.lng, type: 'pothole', title: '', value: '', isNew: true };
          setEditingPoint(newPoint);
          setVisiblePoints(prev => [...prev, newPoint]);
      }
  };
  const handlePointDragEnd = (id, coords) => { /*...*/ };
  const handlePointUpdate = (p) => { /*...*/ setEditingPoint(p); }; // Для динамики иконки
  const savePoint = (p) => { /*...*/ setEditingPoint(null); }; // Сохранение
  const deletePoint = (id) => { setVisiblePoints(prev => prev.filter(p => p.id !== id)); setEditingPoint(null); };
  const cancelEdit = () => { if(editingPoint?.isNew) setVisiblePoints(prev => prev.filter(p => !p.isNew)); setEditingPoint(null); };
  
  const handleMapClickWithAddress = ({ address, location }) => {
     if (mode === 'nav') {
        if(!inputs.origin) setInputs(p=>({...p, origin: address}));
        else { 
            setInputs(p=>({...p, destination: address})); 
            setRouteConfig({origin: inputs.origin, destination: address, key: Date.now()});
            setVisiblePoints([]);
        }
     } else {
        handleMapClick(location);
     }
  };

  return (
    <div className="relative w-screen h-screen bg-gray-100 font-sans overflow-hidden">
      
      <div className="absolute inset-0">
        <BaseMap 
          ref={mapRef}
          provider="google"
          points={visiblePoints}
          routeConfig={routeConfig}
          onPointClick={handleMarkerClick}
          onMapClickWithAddress={handleMapClickWithAddress}
          onRoutesFound={handleRouteFound}
          editingPointId={editingPoint?.id}
          onPointDragEnd={handlePointDragEnd}
          
          // НОВЫЙ ПРОП:
          onMapIdle={handleMapIdle}
        />
      </div>

      {/* Индикатор загрузки */}
      {isLoading && (
         <div className="absolute bottom-10 left-1/2 transform -translate-x-1/2 bg-white px-4 py-2 rounded-full shadow-lg z-50 flex items-center gap-2 text-sm font-bold text-gray-600 animate-fade-in-up">
            <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            {mode === 'nav' ? 'Анализ маршрута...' : 'Поиск объектов в области...'}
         </div>
      )}

      {/* МЕНЮ (Сайдбар) */}
      <div className="absolute top-4 left-4 w-[400px] flex flex-col gap-3 max-h-[95vh] pointer-events-none">
        <div className="bg-white rounded-xl shadow p-2 flex gap-2 pointer-events-auto">
          <button onClick={() => switchMode('nav')} className={`flex-1 py-2 rounded font-bold text-sm ${mode==='nav'?'bg-blue-600 text-white':'bg-gray-100'}`}>🗺️ Навигация</button>
          <button onClick={() => switchMode('edit')} className={`flex-1 py-2 rounded font-bold text-sm ${mode==='edit'?'bg-green-600 text-white':'bg-gray-100'}`}>✏️ Редактор</button>
        </div>

        {/* ... (Остальной JSX код инпутов и списков из предыдущего ответа) ... */}
        {/* Я его сократил, так как он не меняется, но он должен быть тут */}
         {mode === 'nav' && (
             <div className="bg-white rounded-xl shadow p-4 pointer-events-auto space-y-2">
                 <input className="w-full p-2 bg-gray-100 rounded" placeholder="Откуда" value={inputs.origin} onChange={e=>setInputs({...inputs, origin:e.target.value})}/>
                 <input className="w-full p-2 bg-gray-100 rounded" placeholder="Куда" value={inputs.destination} onChange={e=>setInputs({...inputs, destination:e.target.value})}/>
                 <button onClick={handleCalculate} className="w-full bg-blue-600 text-white py-2 rounded">Построить</button>
             </div>
         )}
         
         <div className="bg-white rounded-xl shadow overflow-y-auto pointer-events-auto flex-1 p-2 max-h-[60vh]">
             <div className="p-2 text-xs font-bold text-gray-500 uppercase">
                 {mode === 'nav' ? 'На маршруте' : 'В области видимости'} ({visiblePoints.length})
             </div>
             {visiblePoints.map(p => (
                 <div key={p.id} onClick={()=>handleMarkerClick(p)} className="flex items-center gap-2 p-2 hover:bg-gray-50 cursor-pointer border-b">
                     <span className="text-lg">{POINT_TYPES[p.type]?.icon}</span>
                     <span className="font-bold text-sm">{p.title || 'Новая'}</span>
                 </div>
             ))}
         </div>
      </div>

      {/* Формы редактирования (Справа) */}
      {editingPoint && (
         <div className="absolute top-4 right-4 z-50 pointer-events-auto">
            <PointEditor 
               point={editingPoint} 
               isNew={editingPoint.isNew} 
               onUpdate={handlePointUpdate} 
               onSave={savePoint} 
               onCancel={cancelEdit} 
               onDelete={deletePoint}
            />
         </div>
      )}
    </div>
  );
};

export default App;