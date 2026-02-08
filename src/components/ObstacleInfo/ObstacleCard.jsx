// components/ObstacleInfo/ObstacleCard.jsx
import React from 'react';
import '@google/model-viewer'; // Импорт веб-компонента

const ObstacleCard = ({ data, onClose }) => {
  return (
    <div className="obstacle-card">
      <button onClick={onClose} style={{float:'right'}}>x</button>
      <h3>{data.title}</h3>
      <h3>HELLO</h3>
      
      <div className="specs">
        <p><strong>Тип:</strong> {data.type}</p>
        <p><strong>Высота:</strong> <span style={{color: 'red'}}>{data.height}м</span></p>
      </div>

      {/* Блок 3D Модели */}
      <div className="model-container">
        {data.modelUrl ? (
          <model-viewer
            src={data.modelUrl}
            alt="3D модель препятствия"
            auto-rotate
            camera-controls
            ar // Включает AR на мобильных!
            ar-modes="webxr scene-viewer quick-look"
            style={{ width: '100%', height: '300px', backgroundColor: '#eee' }}
          >
            <div slot="poster">Загрузка 3D...</div>
          </model-viewer>
        ) : (
          <div className="no-model">Нет 3D модели</div>
        )}
      </div>

      {/* Блок Фото */}
      <div className="photo-container">
        <h4>Фото с места:</h4>
        <img src={data.photoUrl} alt="Препятствие" style={{width: '100%', borderRadius: '8px'}}/>
      </div>
    </div>
  );
};

export default ObstacleCard;