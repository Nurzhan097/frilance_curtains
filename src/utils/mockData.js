// src/utils/mockData.js

// SVG пути для иконок (Material Design)
const ICONS = {
  bridge: "M19.4 10c-.7-3.4-3.8-6-7.4-6-3.7 0-6.7 2.6-7.4 6H2v2h20v-2h-2.6zM8 12h8v2H8v-2z", // Мост
  truck: "M20 8h-3V4H3c-1.1 0-2 .9-2 2v11h2c0 1.66 1.34 3 3 3s3-1.34 3-3h6c0 1.66 1.34 3 3 3s3-1.34 3-3h2v-5l-3-4zM6 18.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm13.5-9l1.96 2.5H17V9.5h2.5zm-1.5 9c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z", // Грузовик/Вес
  warning: "M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z", // Восклицательный знак
  narrow: "M6.5 17.5l3.5-3.5V2h4v12l3.5 3.5-1.4 1.4L12 14.8 7.9 18.9l-1.4-1.4z", // Сужение (стрелки)
  parking: "M12.79 3H8v18h4.21c3.73 0 6.79-3.3 6.79-7.5S16.52 3 12.79 3zm.54 11H12V7h1.33c1.64 0 2.96 1.77 2.96 3.5S15.01 14 13.33 14z" // P
};

export const POINT_TYPES = {
  bridge: { label: 'Низкий мост', icon: '🌉', path: ICONS.bridge, color: '#D32F2F', field: 'height' },
  weight: { label: 'Ограничение веса', icon: '⚖️', path: ICONS.truck, color: '#F57F17', field: 'weight' },
  narrow: { label: 'Узкий проезд', icon: '↔️', path: ICONS.narrow, color: '#1976D2', field: 'width' },
  pothole: { label: 'Яма / Ремонт', icon: '🚧', path: ICONS.warning, color: '#5D4037', field: null },
  parking: { label: 'Стоянка', icon: '🅿️', path: ICONS.parking, color: '#388E3C', field: null },
};

export const generateLogisticsPoints = (center, count = 50) => {
  const types = Object.keys(POINT_TYPES);
  return Array.from({ length: count }).map((_, i) => {
    const typeKey = types[Math.floor(Math.random() * types.length)];
    return {
      id: `point-${i}`,
      lat: center.lat + (Math.random() - 0.5) * 0.15,
      lng: center.lng + (Math.random() - 0.5) * 0.25,
      type: typeKey,
      title: `${POINT_TYPES[typeKey].label} №${i + 1}`,
      description: 'Объект проверен службой логистики.',
      value: POINT_TYPES[typeKey].field ? (3 + Math.random() * 5).toFixed(1) : null,
      image: null // Место под base64 картинку
    };
  });
};