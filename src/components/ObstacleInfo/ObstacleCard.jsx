import React from 'react';
import { POINT_TYPES } from '../../utils/mockData';

const ObstacleCard = ({ data, onClose }) => {
  if (!data) return null;
  const typeConfig = POINT_TYPES[data.type] || POINT_TYPES.pothole;

  return (
    <div className="bg-white rounded-xl shadow-lg border-l-4 overflow-hidden animate-fade-in" style={{ borderLeftColor: typeConfig.color }}>
      {/* Шапка */}
      <div className="p-4 flex justify-between items-start border-b bg-gray-50">
        <div>
          <h3 className="font-bold text-lg text-gray-800">{data.title || 'Без названия'}</h3>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <span>{typeConfig.icon}</span>
            <span>{typeConfig.label}</span>
          </div>
        </div>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
      </div>

      <div className="p-4">
        {/* Фотография */}
        {data.image && (
          <div className="mb-4 rounded-lg overflow-hidden border border-gray-200 shadow-sm">
            <img src={data.image} alt="Фото объекта" className="w-full h-40 object-cover" />
          </div>
        )}

        {/* Характеристики */}
        {data.value && (
          <div className="mb-3 inline-block bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-sm font-bold">
             {typeConfig.field === 'height' ? `Высота: ${data.value}м` : 
              typeConfig.field === 'weight' ? `Вес: ${data.value}т` : `Ширина: ${data.value}м`}
          </div>
        )}

        <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded border border-gray-100">
          {data.description || "Нет описания"}
        </p>
      </div>
    </div>
  );
};

export default ObstacleCard;