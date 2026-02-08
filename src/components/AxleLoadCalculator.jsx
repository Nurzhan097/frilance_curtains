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

  // 3. Груз (может быть несколько)
  const [cargos, setCargos] = useState([
    { id: 1, weight: 20000, distFromKingpin: 3.0 }
  ]);

  // 4. Лимиты (для индикации перегруза, упрощенно РФ/ЕС)
  const limits = {
    steer: 8000,   // Передняя ось
    drive: 11500,  // Ведущая ось
    trailer: 24000 // Трехосная тележка
  };

  // --- РАСЧЕТ ФИЗИКИ (Moments & Forces) ---
  const results = useMemo(() => {
    // Агрегируем все грузы в один общий груз
    const totalCargoWeight = cargos.reduce((sum, c) => sum + (c.weight || 0), 0);
    const totalCargoMoment = cargos.reduce((sum, c) => sum + (c.weight || 0) * (c.distFromKingpin || 0), 0);
    
    // Находим общий центр тяжести всех грузов
    const cargoDistFromKingpin = totalCargoWeight > 0 ? totalCargoMoment / totalCargoWeight : 0;

    // ШАГ 1: Баланс Полуприцепа (Находим нагрузку на Седло и Тележку прицепа)
    const distCargoToTrailerAxles = trailerWheelbase - cargoDistFromKingpin;
    const cargoLoadOnKingpin = totalCargoWeight * (distCargoToTrailerAxles / trailerWheelbase);
    const cargoLoadOnTrailerAxles = totalCargoWeight - cargoLoadOnKingpin;
    const totalTrailerAxleLoad = trailerTare + cargoLoadOnTrailerAxles;
    const totalKingpinLoad = trailerKingpinTare + cargoLoadOnKingpin;

    // ШАГ 2: Баланс Тягача (Распределяем нагрузку от Седла на оси тягача)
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
      totalCargoWeight: totalCargoWeight, // Для отображения
      cargoDistFromKingpin: cargoDistFromKingpin, // Для отображения
      isSteerOver: finalSteer > limits.steer,
      isDriveOver: finalDrive > limits.drive,
      isTrailerOver: totalTrailerAxleLoad > limits.trailer
    };
  }, [
    tractorWheelbase, fifthWheelOffset, steerTare, driveTare, 
    trailerWheelbase, trailerTare, trailerKingpinTare, 
    cargos // Зависимость от массива грузов
  ]);

  // --- Функции для управления грузами ---
  const handleCargoChange = (id, field, value) => {
    setCargos(prev => prev.map(c => c.id === id ? { ...c, [field]: Number(value) } : c));
  };

  const addCargo = () => {
    const newId = Date.now();
    // Добавляем новый груз примерно в центре прицепа
    setCargos(prev => [...prev, { id: newId, weight: 0, distFromKingpin: trailerWheelbase / 2 }]);
  };

  const removeCargo = (id) => {
    setCargos(prev => prev.filter(c => c.id !== id));
  };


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
            
            <div className="absolute bottom-20 left-10 w-full h-40 flex items-end">
              
              {/* 1. ТЯГАЧ */}
              <div className="relative h-32 w-24 bg-blue-600 rounded-lg z-10 mr-1">
                 <div className="absolute bottom-0 left-2 w-16 h-16 bg-gray-800 rounded-full border-4 border-gray-600 translate-y-1/2"></div>
                 <div className={`absolute -bottom-16 left-2 w-20 text-center font-bold ${results.isSteerOver ? 'text-red-600 bg-red-100' : 'text-slate-700'}`}>
                    {toTons(results.steer)} т
                 </div>
              </div>

              {/* Шасси тягача */}
              <div className="relative h-4 w-32 bg-gray-700 mb-8 -ml-2">
                 <div className="absolute bottom-0 right-2 w-16 h-16 bg-gray-800 rounded-full border-4 border-gray-600 translate-y-1/2"></div>
                 <div 
                    className="absolute bottom-full right-8 w-8 h-4 bg-black"
                    style={{ right: `${(fifthWheelOffset / tractorWheelbase) * 100}%` }}
                 ></div>
                 <div className={`absolute -bottom-8 right-0 w-20 text-center font-bold ${results.isDriveOver ? 'text-red-600 bg-red-100' : 'text-slate-700'}`}>
                    {toTons(results.drive)} т
                 </div>
              </div>

              {/* 2. ПОЛУПРИЦЕП */}
              <div className="relative h-4 bg-gray-400 -ml-8 mb-12" style={{ width: '400px' }}>
                 <div className="absolute bottom-full left-0 w-full h-2 bg-gray-500"></div>
                 <div className="absolute bottom-0 right-10 w-16 h-16 bg-gray-800 rounded-full border-4 border-gray-600 translate-y-1/2"></div>
                 <div className="absolute bottom-0 right-28 w-16 h-16 bg-gray-800 rounded-full border-4 border-gray-600 translate-y-1/2"></div>
                 
                 {/* Рендерим все грузы */}
                 {cargos.map((cargo, index) => (
                    <div 
                        key={cargo.id}
                        className="absolute bottom-full h-16 bg-orange-500 opacity-80 border-2 border-orange-700 flex items-center justify-center text-white font-bold shadow-lg"
                        style={{
                          width: `${Math.max(20, (cargo.weight / results.totalCargoWeight) * 100)}%`,
                          left: `${(cargo.distFromKingpin / trailerWheelbase) * 280}px`,
                          zIndex: 10 + index
                        }}
                    >
                      {toTons(cargo.weight)}т
                    </div>
                 ))}
                 
                 {/* Общий центр тяжести (декоративно) */}
                 {results.totalCargoWeight > 0 && (
                    <div 
                      className="absolute bottom-[-10px] w-2 h-2 bg-red-500 rounded-full"
                      style={{ left: `${(results.cargoDistFromKingpin / trailerWheelbase) * 280}px`}}
                      title={`Общий ЦТ грузов: ${results.cargoDistFromKingpin.toFixed(2)} м`}
                    ></div>
                 )}


                 <div className={`absolute -bottom-4 right-16 w-24 text-center font-bold ${results.isTrailerOver ? 'text-red-600 bg-red-100' : 'text-slate-700'}`}>
                    {toTons(results.trailer)} т
                 </div>
              </div>

            </div>

            <div className="absolute bottom-10 left-10 right-10 border-t border-gray-300 flex justify-between text-xs text-gray-400 pt-1">
               <span>Бампер</span>
               <span>Седло</span>
               <span>Тележка</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
             <ResultCard title="Ось 1 (Рулевая)" value={results.steer} limit={limits.steer} isOver={results.isSteerOver} />
             <ResultCard title="Ось 2 (Ведущая)" value={results.drive} limit={limits.drive} isOver={results.isDriveOver} />
             <ResultCard title="Тележка п/прицепа" value={results.trailer} limit={limits.trailer} isOver={results.isTrailerOver} />
          </div>
        </div>

        {/* ПРАВАЯ КОЛОНКА: УПРАВЛЕНИЕ */}
        <div className="lg:col-span-4 bg-white p-6 rounded-xl shadow border border-slate-200">
          <h2 className="text-xl font-bold mb-6 text-slate-700">Параметры</h2>

          <div className="space-y-6">
            
            {/* БЛОК ГРУЗОВ */}
            <div className="bg-orange-50 p-4 rounded-lg border border-orange-100">
              <div className="flex justify-between items-center mb-3">
                <h3 className="font-semibold text-orange-800">📦 Грузы</h3>
                <button onClick={addCargo} className="px-3 py-1 bg-green-500 text-white rounded-full text-xs font-bold hover:bg-green-600">+</button>
              </div>
              
              <div className="space-y-3 max-h-48 overflow-y-auto pr-2">
                {cargos.map((cargo, index) => (
                  <div key={cargo.id} className="p-2 bg-white rounded shadow-sm border border-orange-200 relative">
                     <button onClick={() => removeCargo(cargo.id)} className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full text-xs font-bold">×</button>
                     <div className="text-xs font-bold text-gray-500 mb-1">Груз #{index + 1}</div>
                     <div className="flex gap-2">
                       <div>
                         <label className="block text-xs text-gray-600">Вес (кг)</label>
                         <input 
                           type="number" 
                           value={cargo.weight}
                           onChange={(e) => handleCargoChange(cargo.id, 'weight', e.target.value)}
                           className="w-full border rounded p-1 text-sm font-mono"
                         />
                       </div>
                       <div>
                         <label className="block text-xs text-gray-600">Позиция (м)</label>
                         <input 
                           type="number"
                           step="0.1"
                           value={cargo.distFromKingpin}
                           onChange={(e) => handleCargoChange(cargo.id, 'distFromKingpin', e.target.value)}
                           className="w-full border rounded p-1 text-sm font-mono"
                         />
                       </div>
                     </div>
                  </div>
                ))}
              </div>
              {cargos.length === 0 && <div className="text-center text-xs text-gray-500 py-4">Нажмите "+", чтобы добавить груз</div>}
              
              <div className="mt-3 pt-3 border-t border-orange-200 text-sm font-bold text-right">
                 Общий вес груза: {toTons(results.totalCargoWeight)} т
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

            {/* БЛОК ТАРЫ */}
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