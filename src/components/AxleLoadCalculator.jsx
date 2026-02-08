import React, { useState, useMemo } from 'react';

// Компоненты иконок
const TruckIcon = () => <span className="text-2xl mr-2">🚛</span>;
const AlertIcon = () => <span className="text-red-500 font-bold">!</span>;

const AxleLoadCalculator = () => {
  // --- КОНФИГУРАЦИЯ ТС (Вводные данные) ---
  
  // 1. Параметры Тягача
  const [tractorWheelbase, setTractorWheelbase] = useState(3.6); // База тягача (м)
  const [fifthWheelOffset, setFifthWheelOffset] = useState(0.5); // Смещение седла вперед от задней оси (м)
  const [steerTare, setSteerTare] = useState(5000); // Тара на переднюю ось (кг)
  const [driveTare, setDriveTare] = useState(3500); // Тара на заднюю ось/тележку (кг)

  // 2. Параметры Полуприцепа
  const [trailerWheelbase, setTrailerWheelbase] = useState(7.5); // Расстояние от шкворня до центра тележки прицепа (м)
  const [trailerTare, setTrailerTare] = useState(6000); // Вес пустого прицепа на его осях (кг)
  // Предположим, пустой прицеп давит на седло с силой:
  const [trailerKingpinTare, setTrailerKingpinTare] = useState(2000); 

  // 3. Груз
  const [cargoWeight, setCargoWeight] = useState(20000); // Вес груза (кг)
  const [cargoDistFromKingpin, setCargoDistFromKingpin] = useState(3.0); // ЦТ груза от шкворня (м)

  // 4. Лимиты (для индикации перегруза, упрощенно РФ/ЕС)
  const limits = {
    steer: 8000,   // Передняя ось
    drive: 11500,  // Ведущая ось
    trailer: 24000 // Трехосная тележка
  };

  // --- РАСЧЕТ ФИЗИКИ (Moments & Forces) ---
  const results = useMemo(() => {
    // ШАГ 1: Баланс Полуприцепа (Находим нагрузку на Седло и Тележку прицепа)
    // Принимаем точку вращения на осях прицепа.
    // Момент от груза = Вес * Расстояние_до_осей
    // Расстояние от груза до осей прицепа = (База_прицепа - Положение_груза)
    
    const distCargoToTrailerAxles = trailerWheelbase - cargoDistFromKingpin;
    
    // Доля веса груза на Седло (Шкворень)
    // Формула рычага: Force_Kingpin = Weight * (Dist_to_Axles / Wheelbase)
    const cargoLoadOnKingpin = cargoWeight * (distCargoToTrailerAxles / trailerWheelbase);
    
    // Доля веса груза на Тележку прицепа
    const cargoLoadOnTrailerAxles = cargoWeight - cargoLoadOnKingpin;

    // Полная нагрузка на тележку прицепа = Тара + Груз
    const totalTrailerAxleLoad = trailerTare + cargoLoadOnTrailerAxles;

    // Полная нагрузка на Седло (N) = Тара_Шкворня + Груз_на_Шкворень
    const totalKingpinLoad = trailerKingpinTare + cargoLoadOnKingpin;

    // ШАГ 2: Баланс Тягача (Распределяем нагрузку от Седла на оси тягача)
    // Седло давит вниз с силой totalKingpinLoad.
    // Седло смещено на fifthWheelOffset ВПЕРЕД от задней оси.
    
    // Точка вращения - задняя ось тягача.
    // Момент, создаваемый седлом = totalKingpinLoad * fifthWheelOffset
    // Этот момент прижимает переднюю ось.
    
    const addedLoadOnSteer = (totalKingpinLoad * fifthWheelOffset) / tractorWheelbase;
    const addedLoadOnDrive = totalKingpinLoad - addedLoadOnSteer;

    // Итоговые нагрузки
    const finalSteer = steerTare + addedLoadOnSteer;
    const finalDrive = driveTare + addedLoadOnDrive;

    return {
      steer: finalSteer,
      drive: finalDrive,
      trailer: totalTrailerAxleLoad,
      kingpin: totalKingpinLoad,
      // Проверка на перегруз
      isSteerOver: finalSteer > limits.steer,
      isDriveOver: finalDrive > limits.drive,
      isTrailerOver: totalTrailerAxleLoad > limits.trailer
    };
  }, [
    tractorWheelbase, fifthWheelOffset, steerTare, driveTare, 
    trailerWheelbase, trailerTare, trailerKingpinTare, 
    cargoWeight, cargoDistFromKingpin
  ]);

  // Хелпер для форматирования кг в тонны
  const toTons = (kg) => (kg / 1000).toFixed(2);

  return (
    <div className="min-h-screen bg-slate-100 p-6 font-sans text-slate-800">
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* ЗАГОЛОВОК */}
        <div className="lg:col-span-12 bg-white p-4 rounded-xl shadow flex justify-between items-center">
          <h1 className="text-2xl font-bold flex items-center text-slate-700">
            <TruckIcon /> Калькулятор осевых нагрузок (Автопоезд)
          </h1>
          <div className="text-sm text-gray-500">
             Метод статических моментов
          </div>
        </div>

        {/* ЛЕВАЯ КОЛОНКА: ВИЗУАЛИЗАЦИЯ */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* ГРАФИЧЕСКАЯ СХЕМА */}
          <div className="bg-white p-6 rounded-xl shadow h-96 relative border border-slate-200 overflow-hidden select-none">
            <h3 className="text-lg font-semibold mb-4 text-gray-400 absolute top-4 left-6">Схема загрузки</h3>
            
            {/* Контейнер для SVG/CSS графики */}
            <div className="absolute bottom-20 left-10 w-full h-40 flex items-end">
              
              {/* 1. ТЯГАЧ (Кабина) */}
              <div className="relative h-32 w-24 bg-blue-600 rounded-lg z-10 mr-1">
                 <div className="absolute bottom-0 left-2 w-16 h-16 bg-gray-800 rounded-full border-4 border-gray-600 translate-y-1/2"></div>
                 {/* Нагрузка передняя */}
                 <div className={`absolute -bottom-16 left-2 w-20 text-center font-bold ${results.isSteerOver ? 'text-red-600 bg-red-100' : 'text-slate-700'}`}>
                    {toTons(results.steer)} т
                 </div>
              </div>

              {/* Шасси тягача */}
              <div className="relative h-4 w-32 bg-gray-700 mb-8 -ml-2">
                 {/* Задние колеса тягача */}
                 <div className="absolute bottom-0 right-2 w-16 h-16 bg-gray-800 rounded-full border-4 border-gray-600 translate-y-1/2"></div>
                 {/* Седло */}
                 <div 
                    className="absolute bottom-full right-8 w-8 h-4 bg-black"
                    style={{ right: `${(fifthWheelOffset / tractorWheelbase) * 100}%` }} // Условно
                 ></div>
                 {/* Нагрузка задняя */}
                 <div className={`absolute -bottom-8 right-0 w-20 text-center font-bold ${results.isDriveOver ? 'text-red-600 bg-red-100' : 'text-slate-700'}`}>
                    {toTons(results.drive)} т
                 </div>
              </div>

              {/* 2. ПОЛУПРИЦЕП */}
              <div className="relative h-4 bg-gray-400 -ml-8 mb-12" style={{ width: '400px' }}>
                 {/* Платформа */}
                 <div className="absolute bottom-full left-0 w-full h-2 bg-gray-500"></div>
                 
                 {/* Колеса прицепа (Тележка) */}
                 <div className="absolute bottom-0 right-10 w-16 h-16 bg-gray-800 rounded-full border-4 border-gray-600 translate-y-1/2"></div>
                 <div className="absolute bottom-0 right-28 w-16 h-16 bg-gray-800 rounded-full border-4 border-gray-600 translate-y-1/2"></div>
                 
                 {/* ГРУЗ (Двигается) */}
                 <div 
                    className="absolute bottom-full h-24 bg-orange-500 opacity-90 border-2 border-orange-700 flex items-center justify-center text-white font-bold shadow-lg transition-all duration-75 cursor-ew-resize"
                    style={{
                      width: '100px', // Условная ширина
                      left: `${(cargoDistFromKingpin / trailerWheelbase) * 280}px` // Масштабирование перемещения
                    }}
                 >
                   {toTons(cargoWeight)}т
                 </div>

                 {/* Нагрузка прицепа */}
                 <div className={`absolute -bottom-4 right-16 w-24 text-center font-bold ${results.isTrailerOver ? 'text-red-600 bg-red-100' : 'text-slate-700'}`}>
                    {toTons(results.trailer)} т
                 </div>
              </div>

            </div>

            {/* Линейка расстояний (Декор) */}
            <div className="absolute bottom-10 left-10 right-10 border-t border-gray-300 flex justify-between text-xs text-gray-400 pt-1">
               <span>Бампер</span>
               <span>Седло</span>
               <span>Тележка</span>
            </div>
          </div>

          {/* ИНФО-ПАНЕЛЬ РЕЗУЛЬТАТОВ */}
          <div className="grid grid-cols-3 gap-4">
             <ResultCard 
                title="Ось 1 (Рулевая)" 
                value={results.steer} 
                limit={limits.steer} 
                isOver={results.isSteerOver} 
             />
             <ResultCard 
                title="Ось 2 (Ведущая)" 
                value={results.drive} 
                limit={limits.drive} 
                isOver={results.isDriveOver} 
             />
             <ResultCard 
                title="Тележка п/прицепа" 
                value={results.trailer} 
                limit={limits.trailer} 
                isOver={results.isTrailerOver} 
             />
          </div>
        </div>

        {/* ПРАВАЯ КОЛОНКА: УПРАВЛЕНИЕ */}
        <div className="lg:col-span-4 bg-white p-6 rounded-xl shadow border border-slate-200">
          <h2 className="text-xl font-bold mb-6 text-slate-700">Параметры</h2>

          <div className="space-y-6">
            
            {/* БЛОК ГРУЗА */}
            <div className="bg-orange-50 p-4 rounded-lg border border-orange-100">
              <h3 className="font-semibold text-orange-800 mb-3">📦 Груз</h3>
              
              <div className="mb-4">
                <label className="block text-sm text-gray-600 mb-1">Вес груза (кг)</label>
                <input 
                  type="number" 
                  value={cargoWeight}
                  onChange={(e) => setCargoWeight(Number(e.target.value))}
                  className="w-full border rounded p-2 text-lg font-mono"
                />
              </div>

              <div>
                <label className="block text-sm text-gray-600 mb-1">
                  От шкворня до ЦТ груза (м): <span className="font-bold text-orange-600">{cargoDistFromKingpin.toFixed(2)}</span>
                </label>
                <input 
                  type="range" 
                  min="0" max="13.6" step="0.1"
                  value={cargoDistFromKingpin}
                  onChange={(e) => setCargoDistFromKingpin(Number(e.target.value))}
                  className="w-full accent-orange-500 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                />
                <div className="flex justify-between text-xs text-gray-400 mt-1">
                  <span>Шкворень</span>
                  <span>Задний борт</span>
                </div>
              </div>
            </div>

            {/* БЛОК ГЕОМЕТРИИ */}
            <div>
              <h3 className="font-semibold text-slate-700 mb-3">📏 Геометрия (м)</h3>
              
              <div className="grid grid-cols-2 gap-3 mb-3">
                 <div>
                    <label className="text-xs text-gray-500">База тягача</label>
                    <input type="number" step="0.1" value={tractorWheelbase} onChange={e=>setTractorWheelbase(Number(e.target.value))} className="w-full border rounded p-1"/>
                 </div>
                 <div>
                    <label className="text-xs text-gray-500">База прицепа</label>
                    <input type="number" step="0.1" value={trailerWheelbase} onChange={e=>setTrailerWheelbase(Number(e.target.value))} className="w-full border rounded p-1"/>
                 </div>
              </div>
              <div>
                    <label className="text-xs text-gray-500">Смещение седла (от задней оси)</label>
                    <input type="number" step="0.05" value={fifthWheelOffset} onChange={e=>setFifthWheelOffset(Number(e.target.value))} className="w-full border rounded p-1"/>
              </div>
            </div>

            {/* БЛОК ТАРЫ (Свернут для простоты, можно развернуть) */}
            <div className="pt-4 border-t">
              <h3 className="font-semibold text-slate-700 mb-3">⚖️ Веса тары (кг)</h3>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                   <label className="text-xs text-gray-500">Тягач перед</label>
                   <input type="number" value={steerTare} onChange={e=>setSteerTare(Number(e.target.value))} className="w-full border rounded p-1 bg-slate-50"/>
                </div>
                <div>
                   <label className="text-xs text-gray-500">Тягач зад</label>
                   <input type="number" value={driveTare} onChange={e=>setDriveTare(Number(e.target.value))} className="w-full border rounded p-1 bg-slate-50"/>
                </div>
                <div className="col-span-2">
                   <label className="text-xs text-gray-500">Прицеп (тара тележки)</label>
                   <input type="number" value={trailerTare} onChange={e=>setTrailerTare(Number(e.target.value))} className="w-full border rounded p-1 bg-slate-50"/>
                </div>
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
};

// Вспомогательный компонент для карточки результата
const ResultCard = ({ title, value, limit, isOver }) => {
  const percent = Math.min((value / limit) * 100, 100);
  
  return (
    <div className={`p-4 rounded-lg border-l-4 ${isOver ? 'bg-red-50 border-red-500' : 'bg-green-50 border-green-500'} shadow-sm`}>
      <div className="text-xs text-gray-500 uppercase font-bold mb-1">{title}</div>
      <div className="flex justify-between items-end mb-2">
         <span className={`text-2xl font-bold ${isOver ? 'text-red-700' : 'text-slate-800'}`}>
           {(value / 1000).toFixed(2)} <span className="text-sm font-normal text-gray-500">т</span>
         </span>
         <span className="text-xs text-gray-400">из {limit/1000} т</span>
      </div>
      
      {/* Прогресс бар */}
      <div className="w-full bg-gray-200 rounded-full h-2">
        <div 
          className={`h-2 rounded-full ${isOver ? 'bg-red-500' : 'bg-green-500'}`} 
          style={{ width: `${percent}%` }}
        ></div>
      </div>
      
      {isOver && <div className="mt-2 text-xs text-red-600 font-bold flex items-center"><AlertIcon/> Перегруз на {(value - limit).toFixed(0)} кг!</div>}
    </div>
  );
}

export default AxleLoadCalculator;