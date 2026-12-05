import { LocationOption } from '../data/solDamlaEngine';

export interface LiveWeatherData {
  temperatureC: number;
  humidityPct: number;
  cloudCoverPct: number;
  shortwaveRadiationWm2: number;
  estimatedPvPowerW: number;
  rainProbability24h: number;
  isDay: boolean;
  weatherLabel: string;
  fetchedAt: string;
  timezoneLabel: string;
}

function mapWmoCodeToTurkish(code: number, isDay: boolean): string {
  if (code === 0) return isDay ? 'Açık ve Güneşli' : 'Açık (Gece)';
  if (code === 1) return 'Az Bulutlu';
  if (code === 2) return 'Parçalı Bulutlu';
  if (code === 3) return 'Çok Bulutlu';
  if (code === 45 || code === 48) return 'Sisli';
  if (code >= 51 && code <= 57) return 'Çiseleyen Yağmur';
  if (code >= 61 && code <= 65) return 'Yağmurlu';
  if (code >= 66 && code <= 67) return 'Dondurucu Yağmur';
  if (code >= 71 && code <= 77) return 'Kar Yağışlı';
  if (code >= 80 && code <= 82) return 'Sağanak Yağışlı';
  if (code >= 95 && code <= 99) return 'Gökgürültülü Sağanak';
  return 'Değişken Bulutlu';
}

export async function fetchLiveWeatherForLocation(
  latitude: number,
  longitude: number,
  signal?: AbortSignal
): Promise<LiveWeatherData> {
  const url =
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${latitude.toFixed(4)}&longitude=${longitude.toFixed(4)}` +
    `&current=temperature_2m,relative_humidity_2m,cloud_cover,shortwave_radiation,is_day,weather_code` +
    `&hourly=precipitation_probability` +
    `&forecast_days=2&timezone=auto`;

  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(`Open-Meteo HTTP ${response.status}`);
  }

  const data = await response.json();
  const current = data.current ?? {};
  const hourly = data.hourly ?? {};

  const currentTimeStr: string = typeof current.time === 'string' ? current.time : '';
  const hourlyTimes: string[] = Array.isArray(hourly.time) ? hourly.time : [];
  const hourlyRainProbs: number[] = Array.isArray(hourly.precipitation_probability)
    ? hourly.precipitation_probability
    : [];

  let startIdx = 0;
  if (currentTimeStr && hourlyTimes.length > 0) {
    const prefix = currentTimeStr.slice(0, 13); // YYYY-MM-DDTHH
    const foundIdx = hourlyTimes.findIndex((t) => t.startsWith(prefix));
    if (foundIdx >= 0) {
      startIdx = foundIdx;
    }
  }

  const next24Probs = hourlyRainProbs
    .slice(startIdx, startIdx + 24)
    .filter((v) => typeof v === 'number' && !Number.isNaN(v));

  const rainProbability24h =
    next24Probs.length > 0 ? Math.round(Math.max(...next24Probs)) : 0;

  const shortwaveRadiationWm2 = Math.round(Number(current.shortwave_radiation ?? 0));
  const isDay = Number(current.is_day ?? 1) === 1;
  // Nominal 100W PV panel output calibrated at 850 W/m2 STC field irradiance
  const estimatedPvPowerW = Math.round(
    Math.min(100, Math.max(0, (shortwaveRadiationWm2 / 850) * 100))
  );

  const now = new Date();
  const fetchedAt = `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

  return {
    temperatureC: Math.round(Number(current.temperature_2m ?? 0) * 10) / 10,
    humidityPct: Math.round(Number(current.relative_humidity_2m ?? 0)),
    cloudCoverPct: Math.round(Number(current.cloud_cover ?? 0)),
    shortwaveRadiationWm2,
    estimatedPvPowerW,
    rainProbability24h,
    isDay,
    weatherLabel: mapWmoCodeToTurkish(Number(current.weather_code ?? 0), isDay),
    fetchedAt,
    timezoneLabel: typeof data.timezone_abbreviation === 'string' ? data.timezone_abbreviation : 'Lokal',
  };
}

export async function searchLocationsTr(
  query: string,
  signal?: AbortSignal
): Promise<LocationOption[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const url =
    `https://geocoding-api.open-meteo.com/v1/search` +
    `?name=${encodeURIComponent(trimmed)}&count=5&language=tr&format=json`;

  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(`Geocoding HTTP ${response.status}`);
  }

  const data = await response.json();
  const results = Array.isArray(data.results) ? data.results : [];

  return results.map(
    (item: {
      id: number;
      name: string;
      admin1?: string;
      country?: string;
      latitude: number;
      longitude: number;
    }) => ({
      id: `geo-${item.id}`,
      name: item.admin1 && item.admin1 !== item.name ? `${item.admin1} · ${item.name}` : item.name,
      region: item.country ?? 'Konum',
      latitude: Number(item.latitude),
      longitude: Number(item.longitude),
    })
  );
}
