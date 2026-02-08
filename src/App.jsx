import React, { useState, useMemo, useRef, useCallback } from 'react';
import BaseMap from './components/Map/BaseMap';
import PointEditor from './components/Map/PointEditor';
import ObstacleCard from './components/ObstacleInfo/ObstacleCard';
import { generateLogisticsPoints, POINT_TYPES } from './utils/mockData';
import * as turf from '@turf/turf';

const App = () => {
  // --- ДАННЫЕ ---
  const initialPoints = useMemo(() => generateLogisticsPoints({ lat: 43.2389, lng: 76.8897 }, 50), []);
  const [allPoints, setAllPoints] = useState(initialPoints);
  const [visiblePoints, setVisiblePoints] = useState(initialPoints);

  // Режимы: 'nav' (просмотр) | 'edit' (управление)
  const [mode, setMode] = useState('nav'); 
  
  // Активные объекты
  const [selectedPoint, setSelectedPoint] = useState(null); // Для просмотра
  const [editingPoint, setEditingPoint] = useState(null);   // Для редактирования

  // Маршрут
  const [inputs, setInputs] = useState({ origin: '', destination: '' });
  const [routeConfig, setRouteConfig] = useState({ origin: null, destination: null });
  const [routeStats, setRouteStats] = useState(null);

  const mapRef = useRef();

  // --- ЛОГИКА КЛИКА ПО МАРКЕРУ ---
  const handleMarkerClick = (point) => {
    mapRef.current?.panTo(point.lat, point.lng);

    if (mode === 'edit') {
      // В режиме редактирования:
      // 1. Открываем форму редактирования
      setEditingPoint(point);
      // 2. Закрываем карточку просмотра
      setSelectedPoint(null);
    } else {
      // В режиме навигации:
      // 1. Открываем инфо-карточку
      setSelectedPoint(point);
      // 2. Закрываем редактор
      setEditingPoint(null);
    }
  };

  // --- ЛОГИКА ПЕРЕТАСКИВАНИЯ (DRAG & DROP) ---
  const handlePointDragEnd = (pointId, newCoords) => {
    // 1. Обновляем точку в списке видимых (чтобы маркер остался на новом месте)
    const updateList = (list) => list.map(p => 
      p.id === pointId ? { ...p, ...newCoords } : p
    );
    setVisiblePoints(prev => updateList(prev));
    setAllPoints(prev => updateList(prev));

    // 2. ВАЖНО: Если сейчас открыта форма этой точки, обновляем координаты в ней
    if (editingPoint && editingPoint.id === pointId) {
      setEditingPoint(prev => ({ ...prev, ...newCoords }));
    }
  };

  // --- МГНОВЕННОЕ ОБНОВЛЕНИЕ ДАННЫХ (ИЗ ФОРМЫ) ---
  const handlePointUpdate = (updatedPoint) => {
    setEditingPoint(updatedPoint);
    // Обновляем карту сразу (например, если сменили тип иконки)
    setVisiblePoints(prev => prev.map(p => p.id === updatedPoint.id ? updatedPoint : p));
  };

  // --- СОХРАНЕНИЕ ---
  const savePoint = (pointData) => {
    const { isNew, ...cleanPoint } = pointData;
    if (isNew) {
      setAllPoints(prev => [...prev, cleanPoint]);
      setVisiblePoints(prev => [...prev, cleanPoint]);
    } else {
      setAllPoints(prev => prev.map(p => p.id === cleanPoint.id ? cleanPoint : p));
      setVisiblePoints(prev => prev.map(p => p.id === cleanPoint.id ? cleanPoint : p));
    }
    setEditingPoint(null); // Закрываем редактор
    setSelectedPoint(cleanPoint); // Можно открыть карточку просмотра для проверки
    setMode('nav'); // Удобно: после сохранения вернуться в режим просмотра
  };

  // --- ОСТАЛЬНЫЕ ФУНКЦИИ (Маршрут, Клик по карте и т.д.) ---
  // (Оставляем стандартные обработчики, они не меняются)
  const handleMapClickWithAddress = ({ address, location }) => {
     if (mode === 'edit') {
        const newPoint = { id: `new-${Date.now()}`, lat: location.lat, lng: location.lng, type: 'pothole', title: '', isNew: true };
        setEditingPoint(newPoint);
        setVisiblePoints(prev => [...prev, newPoint]);
     } else if (mode === 'nav') {
        if(!inputs.origin) setInputs(p=>({...p, origin: address}));
        else { 
            setInputs(p=>({...p, destination: address}));
            setRouteConfig({origin: inputs.origin, destination: address, key: Date.now()});
        }
     }
  };
  
  const handleCalculate = () => {
      setRouteConfig({origin: inputs.origin, destination: inputs.destination, key: Date.now()});
  };

  const handleRouteFound = useCallback((routes) => {
      // Логика фильтрации точек (как в прошлых примерах)
      const route = routes[0];
      if(!route) return;
      setRouteStats({ distance: route.legs[0].distance.text, duration: route.legs[0].duration.text });
      const path = route.overview_path.map(p => [p.lng(), p.lat()]);
      const lineString = turf.lineString(path);
      const pointsOnPath = allPoints.filter(p => turf.pointToLineDistance(turf.point([p.lng, p.lat]), lineString, {units: 'kilometers'}) < 0.2);
      setVisiblePoints(pointsOnPath);
  }, [allPoints]);

  return (
    <div className="relative w-screen h-screen bg-gray-100 font-sans overflow-hidden">
      
      {/* КАРТА */}
      <div className="absolute inset-0">
        <BaseMap 
          ref={mapRef}
          provider="google"
          points={visiblePoints}
          routeConfig={routeConfig}
          onPointClick={handleMarkerClick}       // <-- Клик открывает разное в зависимости от mode
          onMapClickWithAddress={handleMapClickWithAddress}
          onRoutesFound={handleRouteFound}
          
          // Режим редактирования
          editingPointId={editingPoint?.id}      // <-- Включает Drag&Drop для этой точки
          onPointDragEnd={handlePointDragEnd}    // <-- Обновляет координаты при отпускании мыши
        />
      </div>

      {/* МЕНЮ И СПИСКИ (Слева) */}
      <div className="absolute top-4 left-4 w-[400px] flex flex-col gap-3 max-h-[95vh] pointer-events-none">
         <div className="bg-white rounded-xl shadow p-2 flex gap-2 pointer-events-auto">
            <button onClick={()=>setMode('nav')} className={`flex-1 py-2 rounded font-bold text-sm ${mode==='nav'?'bg-blue-600 text-white':'bg-gray-100'}`}>👁️ Просмотр</button>
            <button onClick={()=>setMode('edit')} className={`flex-1 py-2 rounded font-bold text-sm ${mode==='edit'?'bg-green-600 text-white':'bg-gray-100'}`}>✏️ Редактор</button>
         </div>

         {/* Панель навигации */}
         {mode === 'nav' && (
             <div className="bg-white rounded-xl shadow p-4 pointer-events-auto space-y-2">
                 <input className="w-full p-2 bg-gray-100 rounded" placeholder="Откуда" value={inputs.origin} onChange={e=>setInputs({...inputs, origin:e.target.value})}/>
                 <input className="w-full p-2 bg-gray-100 rounded" placeholder="Куда" value={inputs.destination} onChange={e=>setInputs({...inputs, destination:e.target.value})}/>
                 <button onClick={handleCalculate} className="w-full bg-blue-600 text-white py-2 rounded">Построить маршрут</button>
             </div>
         )}

         {/* Список точек */}
         <div className="bg-white rounded-xl shadow overflow-y-auto pointer-events-auto flex-1 p-2">
             {visiblePoints.map(p => (
                 <div key={p.id} onClick={()=>handleMarkerClick(p)} className="flex items-center gap-2 p-2 hover:bg-gray-50 cursor-pointer border-b">
                     <span className="text-xl">{POINT_TYPES[p.type]?.icon}</span>
                     <div className="flex-1">
                         <div className="font-bold text-sm">{p.title || 'Новая точка'}</div>
                         <div className="text-xs text-gray-500">{POINT_TYPES[p.type]?.label}</div>
                     </div>
                     {/* Кнопка быстрого редактирования */}
                     <button onClick={(e)=>{e.stopPropagation(); setMode('edit'); handleMarkerClick(p)}} className="text-gray-400 hover:text-blue-500">⚙️</button>
                 </div>
             ))}
         </div>
      </div>

      {/* ПРАВАЯ ПАНЕЛЬ: ИЛИ РЕДАКТОР, ИЛИ ПРОСМОТР */}
      
      {/* 1. Редактор (с управлением данными и координатами) */}
      {editingPoint && (
         <div className="absolute top-4 right-4 z-50 pointer-events-auto">
            <PointEditor 
               point={editingPoint} 
               isNew={editingPoint.isNew} 
               onUpdate={handlePointUpdate} // Живое обновление
               onSave={savePoint} 
               onCancel={() => setEditingPoint(null)} 
               onDelete={(id) => { setVisiblePoints(prev=>prev.filter(p=>p.id!==id)); setEditingPoint(null); }}
            />
         </div>
      )}

      {/* 2. Просмотр (Доп. инфо) */}
      {selectedPoint && !editingPoint && (
         <div className="absolute top-4 right-4 z-20 pointer-events-auto w-96">
            <ObstacleCard 
               data={selectedPoint} 
               onClose={() => setSelectedPoint(null)} 
            />
            {/* Кнопка "Перейти к редактированию" */}
            <button 
               onClick={() => { setMode('edit'); setEditingPoint(selectedPoint); setSelectedPoint(null); }}
               className="mt-2 w-full bg-white text-gray-700 font-bold py-2 rounded shadow border border-gray-200 hover:bg-gray-50"
            >
               ✏️ Изменить данные или позицию
            </button>
         </div>
      )}

    </div>
  );
};

export default App;