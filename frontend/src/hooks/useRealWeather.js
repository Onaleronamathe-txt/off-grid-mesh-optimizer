import { useState, useCallback } from 'react';

export function useRealWeather() {
  const [location, setLocation] = useState(null);
  const [weatherData, setWeatherData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [useRealWeather, setUseRealWeather] = useState(false);
  const [lastFetch, setLastFetch] = useState(null);

  const requestLocationAndWeather = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      // Get user's location
      const position = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject);
      });

      const { latitude, longitude } = position.coords;
      setLocation({ latitude, longitude });

      // Fetch weather from Open-Meteo API (free, no key needed)
      const response = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&hourly=temperature_2m,cloudcover,direct_radiation,diffuse_radiation&timezone=auto`
      );

      if (!response.ok) throw new Error('Failed to fetch weather');

      const data = await response.json();
      setWeatherData(data);
      setLastFetch(new Date());
      setUseRealWeather(true);
    } catch (err) {
      setError(err.message || 'Failed to get weather data');
      setUseRealWeather(false);
    } finally {
      setLoading(false);
    }
  }, []);

  const getHourlyForecast = useCallback(() => {
    if (!weatherData?.hourly) return null;

    const { temperature_2m, cloudcover, direct_radiation, diffuse_radiation } = weatherData.hourly;

    return temperature_2m.map((temp, i) => ({
      temperature: temp,
      cloudCover: cloudcover[i] / 100, // Convert to 0-1 range
      directRadiation: direct_radiation[i],
      diffuseRadiation: diffuse_radiation[i],
    }));
  }, [weatherData]);

  return {
    location,
    weatherData,
    loading,
    error,
    useRealWeather,
    lastFetch,
    requestLocationAndWeather,
    getHourlyForecast,
  };
}