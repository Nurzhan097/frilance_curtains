import React, { useRef, useEffect } from 'react';
import '@google/model-viewer';
import './ModelViewer.css'; // Стили для кнопок и прогресс-бара

const ModelViewer = ({ 
  src,           // URL .glb файла
  poster,        // URL картинки-заглушки (пока грузится модель)
  alt,           // Описание для доступности
  annotations = [] // Массив точек с размерами: { id, label, position, normal }
}) => {
  const modelRef = useRef(null);

  // Обработка ошибок загрузки
  useEffect(() => {
    const model = modelRef.current;
    if (model) {
      model.addEventListener('error', (error) => {
        console.error('Ошибка загрузки 3D модели:', error);
      });
    }
  }, []);

  return (
    <div className="model-viewer-wrapper">
      <model-viewer
        ref={modelRef}
        src={src}
        poster={poster}
        alt={alt || "3D модель препятствия"}
        
        // Основные настройки
        camera-controls   // Разрешить вращение мышкой/пальцем
        auto-rotate       // Медленное вращение
        shadow-intensity="1"
        
        // Настройки AR (Дополненной реальности)
        ar
        ar-modes="webxr scene-viewer quick-look" 
        ar-scale="auto"
      >
        
        {/* Кнопка активации AR (появится только на мобильных) */}
        <button slot="ar-button" className="ar-button">
          👋 Посмотреть в AR
        </button>

        {/* Индикатор загрузки */}
        <div id="progress-bar" slot="progress-bar">
          <div className="update-bar"></div>
        </div>

        {/* Рендеринг аннотаций (размеров) */}
        {annotations.map((ann) => (
          <button
            key={ann.id}
            className="hotspot"
            slot={`hotspot-${ann.id}`}
            data-position={ann.position} // Например "0m 1m 0m"
            data-normal={ann.normal}     // Направление стрелки "0m 1m 0m"
          >
            <div className="annotation">{ann.label}</div>
          </button>
        ))}

        {/* Сообщение, если AR не поддерживается (опционально) */}
        <div id="ar-prompt">
          <img src="https://modelviewer.dev/shared-assets/icons/hand.png" alt="AR prompt"/>
        </div>

      </model-viewer>
    </div>
  );
};

export default ModelViewer;