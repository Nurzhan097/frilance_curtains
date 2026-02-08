import React, { useState, useEffect } from 'react';
import { POINT_TYPES } from '../../utils/mockData';

// Добавили prop 'onUpdate' для мгновенной смены иконки на карте
const PointEditor = ({ point, onSave, onUpdate, onCancel, onDelete, isNew }) => {
  const [formData, setFormData] = useState({ ...point });

  useEffect(() => {
    setFormData(prev => ({ ...prev, ...point }));
  }, [point]);

  // Обработка изменений полей
  const handleChange = (field, value) => {
    const newData = { ...formData, [field]: value };
    setFormData(newData);
    // Мгновенно обновляем карту (чтобы сменилась иконка или позиция)
    if (onUpdate) onUpdate(newData);
  };

  // Обработка загрузки фото (Base64)
  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        handleChange('image', reader.result); // Сохраняем картинку как строку
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  const currentTypeConfig = POINT_TYPES[formData.type] || POINT_TYPES.pothole;

  return (
    <div className="bg-white p-5 rounded-xl shadow-2xl border border-gray-200 w-80 animate-fade-in-up max-h-[90vh] overflow-y-auto">
      <div className="flex justify-between items-center mb-4 border-b pb-2">
        <h3 className="text-lg font-bold text-gray-800">
          {isNew ? '✨ Новая точка' : '✏️ Редактирование'}
        </h3>
        <button type="button" onClick={onCancel} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
      </div>
      
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        
        {/* ТИП ОБЪЕКТА (Меняет иконку сразу) */}
        <div>
          <label className="block text-xs font-bold text-gray-500 mb-1">ТИП ОБЪЕКТА</label>
          <div className="relative">
            <select 
              className="w-full p-2 pl-3 bg-gray-50 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
              value={formData.type}
              onChange={e => handleChange('type', e.target.value)}
            >
              {Object.entries(POINT_TYPES).map(([key, val]) => (
                <option key={key} value={key}>{val.label}</option>
              ))}
            </select>
            <div className="absolute right-3 top-2 pointer-events-none text-lg">
               {POINT_TYPES[formData.type]?.icon}
            </div>
          </div>
        </div>

        {/* НАЗВАНИЕ */}
        <div>
          <label className="block text-xs font-bold text-gray-500 mb-1">НАЗВАНИЕ</label>
          <input 
            className="w-full p-2 bg-white border border-gray-300 rounded-lg outline-none focus:border-blue-500"
            value={formData.title}
            onChange={e => handleChange('title', e.target.value)}
            required
          />
        </div>

        {/* ФОТО (Новое поле) */}
        <div>
          <label className="block text-xs font-bold text-gray-500 mb-1">ФОТОФИКСАЦИЯ</label>
          {formData.image ? (
            <div className="relative mb-2">
              <img src={formData.image} alt="Preview" className="w-full h-32 object-cover rounded-lg border" />
              <button 
                type="button"
                onClick={() => handleChange('image', null)}
                className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs"
              >✕</button>
            </div>
          ) : (
            <label className="flex flex-col items-center justify-center w-full h-20 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50">
              <span className="text-xs text-gray-500">Нажмите для загрузки фото</span>
              <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} />
            </label>
          )}
        </div>

        {/* ДИНАМИЧЕСКИЕ ПОЛЯ */}
        {currentTypeConfig.field && (
          <div className="bg-yellow-50 p-2 rounded-lg border border-yellow-200">
            <label className="block text-xs font-bold text-yellow-800 mb-1 uppercase">
              {currentTypeConfig.field === 'height' ? 'Высота (м)' : currentTypeConfig.field === 'weight' ? 'Вес (т)' : 'Ширина (м)'}
            </label>
            <input 
              type="number" step="0.1"
              className="w-full p-1 bg-white border border-yellow-300 rounded outline-none font-bold text-gray-800"
              value={formData.value || ''}
              onChange={e => handleChange('value', e.target.value)}
              required
            />
          </div>
        )}

        {/* ОПИСАНИЕ */}
        <div>
          <label className="block text-xs font-bold text-gray-500 mb-1">ОПИСАНИЕ</label>
          <textarea 
            className="w-full p-2 bg-white border border-gray-300 rounded-lg text-sm h-20 resize-none outline-none"
            value={formData.description || ''}
            onChange={e => handleChange('description', e.target.value)}
          />
        </div>

        {/* КНОПКИ */}
        <div className="flex gap-2 mt-2 pt-2 border-t">
          <button type="submit" className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 rounded-lg font-bold shadow-sm">Сохранить</button>
          {!isNew && onDelete && (
            <button type="button" onClick={() => { if(window.confirm('Удалить?')) onDelete(formData.id); }} className="px-3 bg-red-50 text-red-500 hover:bg-red-100 rounded-lg border border-red-200">🗑️</button>
          )}
        </div>
      </form>
    </div>
  );
};

export default PointEditor;