import React from 'react';
import PlaceAutocomplete from '../Map/PlaceAutocomplete';
import { POINT_TYPES } from '../../utils/mockData';

const Sidebar = ({
  isCollapsed,
  mode,
  onModeChange,
  inputs,
  onPlaceSelect,
  onCalculate,
  directions,
  visiblePoints,
  selectedPoint,
  editingPoint,
  onMarkerClick,
  onShowVehicleStatus,
}) => {
  return (
      <div
        className={`absolute top-4 left-4 z-10 transition-transform duration-300 ease-in-out transform ${
          isCollapsed ? '-translate-x-[calc(100%+2rem)]' : 'translate-x-0'
        } w-[400px] max-h-[96vh] bg-white shadow-2xl rounded-2xl flex flex-col overflow-hidden`}
      >
        {/* Хедер */}
        <div className="p-4 bg-white">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-xl font-bold text-gray-800">Logistic Map</h1>
            <button className="p-2 rounded-full hover:bg-gray-100">
               <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
               </svg>
            </button>
          </div>
          <div className="flex gap-2">
             <button onClick={() => onModeChange('nav')} className={`flex-1 py-2 rounded-md font-semibold text-sm transition-colors ${mode === 'nav' ? 'bg-blue-100 text-blue-700' : 'bg-transparent text-gray-500 hover:bg-gray-100'}`}>Маршрут</button>
             <button onClick={() => onModeChange('edit')} className={`flex-1 py-2 rounded-md font-semibold text-sm transition-colors ${mode === 'edit' ? 'bg-green-100 text-green-700' : 'bg-transparent text-gray-500 hover:bg-gray-100'}`}>Редактор</button>
          </div>
        </div>

        {/* Контент */}
        <div className="flex-1 overflow-y-auto" data-simplebar style={{ maskImage: 'linear-gradient(to bottom, transparent, #000 20px, #000 calc(100% - 20px), transparent)' }}>
          {mode === 'nav' && (
            <div className="p-4 space-y-3">
              <div className="flex items-start gap-3">
                  <div className="flex flex-col items-center mt-3">
                     <div className="w-2 h-2 bg-gray-400 rounded-full"/>
                     <div className="w-px h-8 bg-gray-300 my-1"/>
                     <div className="w-2 h-2 bg-gray-600 rounded-sm"/>
                  </div>
                  <div className="flex-1 space-y-2">
                     <PlaceAutocomplete
                        placeholder="Откуда"
                        defaultValue={inputs.origin}
                        onPlaceSelect={(place) => onPlaceSelect('origin', place)}
                        className="w-full p-3 bg-gray-50 rounded-lg border-2 border-transparent focus:ring-2 focus:ring-blue-500 focus:bg-white focus:border-blue-500 outline-none text-sm"
                     />
                     <PlaceAutocomplete
                        placeholder="Куда"
                        defaultValue={inputs.destination}
                        onPlaceSelect={(place) => onPlaceSelect('destination', place)}
                        className="w-full p-3 bg-gray-50 rounded-lg border-2 border-transparent focus:ring-2 focus:ring-blue-500 focus:bg-white focus:border-blue-500 outline-none text-sm"
                     />
                  </div>
              </div>
              <button onClick={onCalculate} className="w-full bg-blue-600 text-white py-3 rounded-lg font-bold hover:bg-blue-700 shadow-sm transition-all active:scale-95">
                Рассчитать
              </button>
            </div>
          )}

          <div className="p-4 border-t border-gray-100">
            {directions && mode === 'nav' && (
              <div className="mb-4 p-4 bg-blue-50 rounded-xl">
                <div className="text-xl font-bold text-blue-900">{directions.routes[0].legs[0].duration.text}</div>
                <div className="text-sm text-blue-700">{directions.routes[0].legs[0].distance.text}</div>
              </div>
            )}

            <div className="px-2 pb-2 text-xs font-bold text-gray-400 uppercase tracking-wider">
              {visiblePoints.length > 0 ? `Объекты (${visiblePoints.length})` : 'Нет объектов в этой области'}
            </div>
            
            <div className="space-y-2">
              {visiblePoints.map(p => {
                  const isActive = selectedPoint?.id === p.id || editingPoint?.id === p.id;
                  return (
                    <div key={p.id} onClick={()=>onMarkerClick(p)} className={`flex items-center gap-4 p-3 rounded-lg border-2 cursor-pointer transition-all ${isActive ? 'bg-blue-50 border-blue-500 shadow-sm' : 'bg-white border-transparent hover:bg-gray-50 hover:shadow-sm'}`}>
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-xl ${isActive ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-600'}`}>{POINT_TYPES[p.type]?.icon}</div>
                        <div className="flex-1 min-w-0">
                            <div className="font-bold text-sm truncate text-gray-900">{p.title || 'Новая точка'}</div>
                            <div className="text-xs text-gray-500">{POINT_TYPES[p.type]?.label}</div>
                        </div>
                    </div>
                  );
              })}
            </div>
          </div>
        </div>

        {/* Футер */}
        <div className="p-4 bg-white">
          <button
            onClick={onShowVehicleStatus}
            className="w-full flex items-center justify-center gap-2 py-3 bg-gray-100 text-gray-700 rounded-lg font-bold hover:bg-gray-200 transition-colors"
          >
            <span>🚛</span>
            <span>Состояние ТС</span>
          </button>
        </div>
      </div>
  );
};

export default Sidebar;