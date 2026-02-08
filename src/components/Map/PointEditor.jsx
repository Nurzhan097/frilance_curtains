import React, { useState, useEffect } from 'react';
import { POINT_TYPES } from '../../utils/mockData';

const PointEditor = ({ point, onSave, onUpdate, onCancel, onDelete, isNew }) => {
  const [formData, setFormData] = useState({ ...point });

  // Синхронизация: Если App.jsx обновил point (например, после Drag&Drop), обновляем форму
  useEffect(() => {
    setFormData(prev => ({ ...prev, ...point }));
  }, [point]);

  const handleChange = (field, value) => {
    const newData = { ...formData, [field]: value };
    setFormData(newData);
    if (onUpdate) onUpdate(newData);
  };

  return (
    <div className="bg-white p-5 rounded-xl shadow-2xl border border-blue-500 w-80 animate-fade-in-up">
      <div className="flex justify-between items-center mb-4 border-b pb-2">
        <h3 className="text-lg font-bold text-gray-800">
          {isNew ? '📍 Создание' : '⚙️ Управление'}
        </h3>
        <button onClick={onCancel} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
      </div>
      
      <form onSubmit={(e) => { e.preventDefault(); onSave(formData); }} className="flex flex-col gap-3">
        
        {/* УПРАВЛЕНИЕ ПОЗИЦИЕЙ */}
        <div className="bg-blue-50 p-2 rounded border border-blue-100">
          <label className="text-[10px] font-bold text-blue-800 uppercase mb-1 block">Геопозиция (Drag & Drop)</label>
          <div className="flex gap-2">
            <div className="flex-1">
               <span className="text-[10px] text-gray-500">Lat</span>
               <div className="font-mono text-xs font-bold">{formData.lat.toFixed(6)}</div>
            </div>
            <div className="flex-1">
               <span className="text-[10px] text-gray-500">Lng</span>
               <div className="font-mono text-xs font-bold">{formData.lng.toFixed(6)}</div>
            </div>
          </div>
          <div className="text-[10px] text-blue-600 mt-1 italic text-center">
             ✋ Перетащите маркер на карте
          </div>
        </div>

        {/* ТИП */}
        <div>
          <label className="text-xs font-bold text-gray-500">Тип объекта</label>
          <select 
            className="w-full p-2 bg-white border rounded"
            value={formData.type}
            onChange={e => handleChange('type', e.target.value)}
          >
            {Object.entries(POINT_TYPES).map(([key, val]) => (
              <option key={key} value={key}>{val.label}</option>
            ))}
          </select>
        </div>

        {/* НАЗВАНИЕ */}
        <input 
          className="w-full p-2 border rounded"
          placeholder="Название"
          value={formData.title}
          onChange={e => handleChange('title', e.target.value)}
        />

        {/* ОПИСАНИЕ */}
        <textarea 
          className="w-full p-2 border rounded text-sm h-16 resize-none"
          placeholder="Описание..."
          value={formData.description || ''}
          onChange={e => handleChange('description', e.target.value)}
        />

        {/* КНОПКИ */}
        <div className="flex gap-2 pt-2 border-t mt-1">
          <button type="submit" className="flex-1 bg-green-600 text-white py-2 rounded font-bold hover:bg-green-700">Сохранить</button>
          {!isNew && (
             <button type="button" onClick={() => { if(window.confirm('Удалить?')) onDelete(formData.id); }} className="px-3 bg-red-100 text-red-500 rounded hover:bg-red-200">🗑️</button>
          )}
        </div>
      </form>
    </div>
  );
};

export default PointEditor;