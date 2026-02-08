import React, { useState } from 'react';
import BaseMap from './components/Map/BaseMap';
import ObstacleCard from './components/ObstacleInfo/ObstacleCard';
import './App.css';

const App = () => {
  // Состояние: какая карта выбрана ('osm' или 'google')
  const [mapProvider, setMapProvider] = useState('osm'); 
  
  // Состояние: какой объект сейчас выбран (null = ничего не выбрано)
  const [selectedObstacle, setSelectedObstacle] = useState(null);

  // --- ТЕСТОВЫЕ ДАННЫЕ ---
  // В будущем эти данные будут приходить с вашего бэкенда (API)
  const obstacles = [
    {
      id: 1,
      lat: 51.505, 
      lng: -0.09,
      type: 'bridge', 
      title: 'Низкий проезд (Демо)',
      height: 3.8, 
      // Используем публичную модель для теста. 
      // Если у вас есть файл в папке public, замените на '/bridge.glb'
      modelUrl: 'https://modelviewer.dev/shared-assets/models/Astronaut.glb', 
      photoUrl: 'https://via.placeholder.com/400x300?text=Photo+of+Bridge',
      annotations: [
        {
          id: 'h1',
          label: 'Высота 3.8м',
          position: '0m 1.8m 0m',
          normal: '0m 0m 1m'
        }
      ]
    },
    {
      id: 2,
      lat: 51.515,
      lng: -0.1,
      type: 'pothole', 
      title: 'Опасная яма',
      height: 0,
      modelUrl: null, // У этого объекта нет 3D модели
      photoUrl: 'https://via.placeholder.com/400x300?text=Road+Damage'
    }
  ];

  return (
    <div className="app-container">
      {/* ЛЕВАЯ ПАНЕЛЬ (Сайдбар) */}
      <div className="sidebar">
        <h2 style={{marginTop: 0}}>Logistics 3D</h2>
        
        {/* Переключатель карт */}
        <div className="controls">
          <label style={{display: 'block', marginBottom: '5px'}}><strong>Выбор карты:</strong></label>
          <select 
            onChange={(e) => setMapProvider(e.target.value)} 
            value={mapProvider}
            style={{width: '100%', padding: '8px'}}
          >
            <option value="osm">OpenStreetMap (Бесплатно)</option>
            <option value="google">Google Maps (Нужен API Key)</option>
          </select>
        </div>

        <hr style={{margin: '20px 0', border: '0', borderTop: '1px solid #ddd'}}/>

        {/* Информация об объекте или заглушка */}
        {selectedObstacle ? (
          <ObstacleCard 
            data={selectedObstacle} 
            onClose={() => setSelectedObstacle(null)}
          />
        ) : (
          <div style={{color: '#666', textAlign: 'center', marginTop: '20px'}}>
            <p>📍 Выберите точку на карте, чтобы увидеть детали, фото и 3D-модель.</p>
          </div>
        )}
      </div>

      {/* ПРАВАЯ ЧАСТЬ (Карта) */}
      <div className="map-wrapper">
        <BaseMap 
          provider={mapProvider}
          markers={obstacles}
          onMarkerClick={setSelectedObstacle}
          // Центр карты (Лондон, так как там тестовые координаты)
          center={{ lat: 51.505, lng: -0.09 }}
          zoom={13}
        />
      </div>
    </div>
  );
};

export default App;