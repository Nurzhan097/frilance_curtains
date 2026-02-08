import React, { useState, useEffect } from 'react';
import { POINT_TYPES } from '../../utils/mockData';

const PointEditor = ({ point, onSave, onUpdate, onCancel, onDelete, isNew }) => {
  const [formData, setFormData] = useState({ ...point });

  // Синхронизация при Drag&Drop
  useEffect(() => {
    setFormData(prev => ({ ...prev, ...point }));
  }, [point]);

  // Универсальный обработчик
  const handleChange = (field, value) => {
    const newData = { ...formData, [field]: value };
    setFormData(newData);
    // Мгновенное обновление (для смены иконки на карте)
    if (onUpdate) onUpdate(newData);
  };

  // Загрузка фото
  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => handleChange('image', reader.result);
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="bg-white p-5 rounded-xl shadow-2xl border border-blue-500 w-80 animate-fade-in-up max-h-[90vh] overflow-y-auto">
      <div className="flex justify-between items-center mb-4 border-b pb-2">
        <h3 className="text-lg font-bold text-gray-800">
          {isNew ? '📍 Создание' : '⚙️ Редактор'}
        </h3>
        <button type="button" onClick={onCancel} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
      </div>
      
      <form onSubmit={(e) => { e.preventDefault(); onSave(formData); }} className="flex flex-col gap-3">
        
        {/* КООРДИНАТЫ (Drag info) */}
        <div className="bg-blue-50 p-2 rounded border border-blue-100">
          <label className="text-[10px] font-bold text-blue-800 uppercase mb-1 block">Геопозиция</label>
          <div className="flex gap-2 text-xs font-mono font-bold text-gray-700">
            <div className="flex-1 bg-white p-1 rounded border">Lat: {formData.lat.toFixed(5)}</div>
            <div className="flex-1 bg-white p-1 rounded border">Lng: {formData.lng.toFixed(5)}</div>
          </div>
          <div className="text-[10px] text-blue-600 mt-1 italic text-center">✋ Перетащите маркер на карте</div>
        </div>

        {/* ТИП */}
        <div>
          <label className="text-xs font-bold text-gray-500 block mb-1">ТИП ОБЪЕКТА</label>
          <select 
            className="w-full p-2 bg-white border border-gray-300 rounded outline-none focus:border-blue-500"
            value={formData.type}
            onChange={e => handleChange('type', e.target.value)}
          >
            {Object.entries(POINT_TYPES).map(([key, val]) => (
              <option key={key} value={key}>{val.label}</option>
            ))}
          </select>
        </div>

        {/* НАЗВАНИЕ */}
        <div>
          <label className="text-xs font-bold text-gray-500 block mb-1">НАЗВАНИЕ</label>
          <input 
            className="w-full p-2 border border-gray-300 rounded outline-none focus:border-blue-500"
            value={formData.title}
            onChange={e => handleChange('title', e.target.value)}
            required
          />
        </div>

        {/* ФОТО */}
        <div>
          <label className="text-xs font-bold text-gray-500 block mb-1">ФОТО</label>
          {formData.image ? (
            <div className="relative">
              <img src={formData.image} alt="preview" className="w-full h-24 object-cover rounded border" />
              <button type="button" onClick={() => handleChange('image', null)} className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs">✕</button>
            </div>
          ) : (
            <label className="block w-full p-2 border-2 border-dashed border-gray-300 rounded text-center text-xs text-gray-500 cursor-pointer hover:bg-gray-50">
              Загрузить фото
              <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload}/>
            </label>
          )}
        </div>

        {/* ДИНАМИЧЕСКИЕ ПОЛЯ */}
        {POINT_TYPES[formData.type]?.field && (
          <div className="bg-yellow-50 p-2 rounded border border-yellow-200">
             <label className="text-[10px] font-bold text-yellow-800 uppercase block mb-1">
                {POINT_TYPES[formData.type].field === 'height' ? 'Высота (м)' : 'Вес (т) / Ширина (м)'}
             </label>
             <input 
               type="number" step="0.1" 
               className="w-full p-1 border border-yellow-300 rounded outline-none font-bold"
               value={formData.value || ''}
               onChange={e => handleChange('value', e.target.value)}
             />
          </div>
        )}

        {/* ОПИСАНИЕ */}
        <textarea 
          className="w-full p-2 border border-gray-300 rounded text-sm h-16 resize-none outline-none focus:border-blue-500"
          placeholder="Описание..."
          value={formData.description || ''}
          onChange={e => handleChange('description', e.target.value)}
        />

        {/* КНОПКИ */}
        <div className="flex gap-2 pt-2 border-t mt-1">
          <button type="submit" className="flex-1 bg-green-600 text-white py-2 rounded font-bold hover:bg-green-700 shadow-sm">Сохранить</button>
          {!isNew && onDelete && (
             <button type="button" onClick={() => { if(window.confirm('Удалить?')) onDelete(formData.id); }} className="px-3 bg-red-50 text-red-500 rounded border border-red-100 hover:bg-red-100">🗑️</button>
          )}
        </div>
      </form>
    </div>
  );
};

export default PointEditor;