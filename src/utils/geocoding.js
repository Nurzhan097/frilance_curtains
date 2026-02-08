// src/utils/geocoding.js

// Функция для превращения адреса в координаты
export const geocodeAddress = async (address) => {
  if (!address) return null;

  try {
    // Используем бесплатный API Nominatim от OpenStreetMap
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&limit=1`;
    
    const response = await fetch(url, {
      headers: { 'Accept-Language': 'ru' } // Хотим результаты на русском
    });
    
    const data = await response.json();

    if (data && data.length > 0) {
      return {
        lat: parseFloat(data[0].lat),
        lng: parseFloat(data[0].lon),
        displayName: data[0].display_name
      };
    }
    return null;
  } catch (error) {
    console.error("Ошибка геокодинга:", error);
    return null;
  }
};