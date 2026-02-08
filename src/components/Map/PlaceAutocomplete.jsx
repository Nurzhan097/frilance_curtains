import React, { useRef, useEffect } from 'react';

const PlaceAutocomplete = ({ onPlaceSelect, placeholder, defaultValue }) => {
  const containerRef = useRef(null);
  const elementRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // 1. Создаем элемент, если его еще нет
    if (!elementRef.current) {
      // Создаем новый PlaceAutocompleteElement
      const autocomplete = new window.google.maps.places.PlaceAutocompleteElement();
      autocomplete.placeholder = placeholder || "Введите адрес";
      
      // Настраиваем стили (можно через CSS класс, но здесь для надежности инлайн)
      autocomplete.style.width = '100%';
      autocomplete.style.height = '40px'; // Высота как у ваших прошлых инпутов
      
      // Добавляем слушатель события выбора
      autocomplete.addEventListener('gmp-places-select', async ({ place }) => {
        // Нам нужно явно запросить поля (адрес и координаты)
        await place.fetchFields({ fields: ['formattedAddress', 'location'] });
        onPlaceSelect(place);
      });

      // Вставляем в DOM
      containerRef.current.appendChild(autocomplete);
      elementRef.current = autocomplete;
    }
  }, [onPlaceSelect, placeholder]);

  // 2. Синхронизация значения (если мы поменяли адрес через карту/маршрут)
  useEffect(() => {
    if (elementRef.current && defaultValue !== undefined && elementRef.current.value !== defaultValue) {
      elementRef.current.value = defaultValue;
    }
  }, [defaultValue]);

  return (
    <div 
      ref={containerRef} 
      className="w-full" 
      style={{ minHeight: '40px' }} // Резервируем место
    />
  );
};

export default PlaceAutocomplete;