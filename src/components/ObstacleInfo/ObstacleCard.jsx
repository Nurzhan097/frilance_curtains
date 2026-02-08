import React from 'react';
import { POINT_TYPES } from '../../utils/mockData';

const ObstacleCard = ({ data, onClose }) => {
  if (!data) return null;
  const typeConfig = POINT_TYPES[data.type] || POINT_TYPES.pothole;

  return (
    <div className="bg-white rounded-xl shadow-2xl border-l-4 overflow-hidden animate-fade-in" style={{ borderLeftColor: typeConfig.color }}>
      {/* Шапка */}
      <div className="p-4 flex justify-between items-start border-b bg-gray-50">
        <div>
          <h3 className="font-bold text-lg text-gray-800">{data.title || 'Без названия'}</h3>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            {/* Иконка SVG инлайн или эмодзи */}
            <span style={{ color: typeConfig.color }}>{typeConfig.icon}</span>
            <span>{typeConfig.label}</span>
          </div>
        </div>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
      </div>

      <div className="p-4 max-h-[60vh] overflow-y-auto">
        {/* Фотография */}
        {data.image ? (
          <div className="mb-4 rounded-lg overflow-hidden border border-gray-200 shadow-sm">
            <img src={data.image} alt="Фото объекта" className="w-full h-40 object-cover" />
          </div>
        ) : (
          <div className="mb-4 h-20 bg-gray-100 rounded-lg flex items-center justify-center text-gray-400 text-xs">
            Нет фото
          </div>
        )}

        {/* Характеристики (Высота/Вес) */}
        {data.value && (
          <div className="mb-3 inline-block bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-sm font-bold shadow-sm">
             {typeConfig.field === 'height' ? `Высота: ${data.value} м` : 
              typeConfig.field === 'weight' ? `Макс вес: ${data.value} т` : `Ширина: ${data.value} м`}
          </div>
        )}

        {/* Описание */}
        <div className="text-sm text-gray-600 bg-gray-50 p-3 rounded border border-gray-100">
          <span className="font-bold text-gray-700 block mb-1">Описание:</span>
          {data.description || "Нет описания"}
        </div>
        
        {/* Координаты */}
        <div className="mt-3 text-[10px] text-gray-400 font-mono">
           {data.lat.toFixed(6)}, {data.lng.toFixed(6)}
        </div>
      </div>
    </div>
  );
};

export default ObstacleCard;