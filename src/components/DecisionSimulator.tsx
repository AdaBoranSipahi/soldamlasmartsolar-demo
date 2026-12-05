import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  CloudRain,
  Droplets,
  Layers,
  MapPin,
  Navigation,
  PauseCircle,
  Plus,
  PowerOff,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  Sprout,
  Sun,
  Thermometer,
  Wifi,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import {
  CROP_PROFILES,
  DecisionEvaluation,
  DecisionTone,
  LOCATION_PRESETS,
  LocationOption,
  SOIL_PROFILES,
  SimulatorInputs,
  computeHysteresisBounds,
} from '../data/solDamlaEngine';
import { LiveWeatherData, searchLocationsTr } from '../services/weatherService';

interface DecisionSimulatorProps {
  inputs: SimulatorInputs;
  evaluation: DecisionEvaluation;
  wasPumpActive: boolean;
  selectedLocation: LocationOption;
  customLocations: LocationOption[];
  liveWeather: LiveWeatherData | null;
  weatherLoading: boolean;
  weatherError: string | null;
  manualWeatherOverride: boolean;
  onUpdateInputs: (next: Partial<SimulatorInputs>, isWeatherSlider?: boolean) => void;
  onSelectLocation: (loc: LocationOption) => void;
  onUseCurrentGps: () => void;
  onRefreshWeather: () => void;
  onSyncLiveWeather: () => void;
  onApplyPreset: (preset: Omit<SimulatorInputs, 'cropId' | 'soilId'>) => void;
  onReset: () => void;
  onLogTelemetry: () => void;
  justLogged: boolean;
}

const PRESETS: {
  id: string;
  label: string;
  values: Omit<SimulatorInputs, 'cropId' | 'soilId'>;
}[] = [
  {
    id: 'optimal',
    label: 'Kurak & Güneşli',
    values: { soilMoisture: 42, rainProbability: 10, solarPower: 85, apiConnected: true },
  },
  {
    id: 'low-pv',
    label: 'Bulutlu / Düşük PV',
    values: { soilMoisture: 38, rainProbability: 15, solarPower: 28, apiConnected: true },
  },
  {
    id: 'rain',
    label: 'Yağış Bekleniyor',
    values: { soilMoisture: 40, rainProbability: 65, solarPower: 75, apiConnected: true },
  },
  {
    id: 'target',
    label: 'Hedef Nem (%78)',
    values: { soilMoisture: 78, rainProbability: 10, solarPower: 82, apiConnected: true },
  },
  {
    id: 'safemode',
    label: 'API Kesintisi',
    values: { soilMoisture: 44, rainProbability: 70, solarPower: 25, apiConnected: false },
  },
];

function getToneVisuals(tone: DecisionTone) {
  switch (tone) {
    case 'active':
      return {
        border: 'border-emerald-500/40',
        surface: 'bg-emerald-500/12',
        text: 'text-emerald-400',
        icon: CheckCircle2,
        relayLabel: 'AÇIK (Röle Tetiklendi)',
      };
    case 'solar-wait':
      return {
        border: 'border-amber-500/40',
        surface: 'bg-amber-500/12',
        text: 'text-amber-400',
        icon: PauseCircle,
        relayLabel: 'KAPALI (PV Eşiğinin Altında)',
      };
    case 'rain-wait':
      return {
        border: 'border-sky-500/40',
        surface: 'bg-sky-500/12',
        text: 'text-sky-400',
        icon: CloudRain,
        relayLabel: 'KAPALI (Yağış Ertelemesi)',
      };
    case 'stopped':
    default:
      return {
        border: 'border-slate-700',
        surface: 'bg-slate-800/80',
        text: 'text-slate-200',
        icon: PowerOff,
        relayLabel: 'KAPALI (Hedef / Bekleme)',
      };
  }
}

export const DecisionSimulator: React.FC<DecisionSimulatorProps> = ({
  inputs,
  evaluation,
  wasPumpActive,
  selectedLocation,
  customLocations,
  liveWeather,
  weatherLoading,
  weatherError,
  manualWeatherOverride,
  onUpdateInputs,
  onSelectLocation,
  onUseCurrentGps,
  onRefreshWeather,
  onSyncLiveWeather,
  onApplyPreset,
  onReset,
  onLogTelemetry,
  justLogged,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<LocationOption[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);

  const { crop, soil, startThreshold, stopThreshold } = computeHysteresisBounds(
    inputs.cropId,
    inputs.soilId
  );

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(event.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSearchResults([]);
      setSearching(false);
      setSearchError(null);
      setHasSearched(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        setSearching(true);
        setSearchError(null);
        const results = await searchLocationsTr(trimmed, controller.signal);
        if (!controller.signal.aborted) {
          setSearchResults(results);
          setHasSearched(true);
          setSearchOpen(true);
        }
      } catch {
        if (!controller.signal.aborted) {
          setSearchResults([]);
          setSearchError('Konum servisine ulaşılamadı.');
          setHasSearched(true);
          setSearchOpen(true);
        }
      } finally {
        if (!controller.signal.aborted) {
          setSearching(false);
        }
      }
    }, 350);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery]);

  const allLocations = [...customLocations, ...LOCATION_PRESETS];
  const toneStyle = getToneVisuals(evaluation.tone);
  const StatusIcon = toneStyle.icon;

  const moistureTrack = `linear-gradient(to right, #0284C7 0%, #0284C7 ${inputs.soilMoisture}%, rgba(148,163,184,0.28) ${inputs.soilMoisture}%, rgba(148,163,184,0.28) 100%)`;
  const rainTrack = `linear-gradient(to right, #0284C7 0%, #0284C7 ${inputs.rainProbability}%, rgba(148,163,184,0.28) ${inputs.rainProbability}%, rgba(148,163,184,0.28) 100%)`;
  const solarTrack = `linear-gradient(to right, #F59E0B 0%, #F59E0B ${inputs.solarPower}%, rgba(148,163,184,0.28) ${inputs.solarPower}%, rgba(148,163,184,0.28) 100%)`;

  return (
    <section id="simulator" aria-labelledby="simulator-heading" className="scroll-mt-8">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium tracking-wide text-slate-500 dark:text-slate-400">
            Modül 01 · Gerçek Zamanlı Algoritma Doğrulama
          </p>
          <h2
            id="simulator-heading"
            className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl"
          >
            İnteraktif ESP32 Karar Motoru Simülatörü
          </h2>
        </div>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex min-h-[40px] items-center justify-center gap-2 self-start rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 sm:self-auto whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Varsayılana Sıfırla
        </button>
      </div>

      {/* Field Configuration Bar: Bitki Türü, Toprak Yapısı & Lokasyon + Live Weather */}
      <div className="mb-6 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {/* 1. Bitki Türü */}
          <div>
            <label
              htmlFor="crop-select"
              className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              <Sprout className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>Bitki Türü (Sezonluk Ekin)</span>
            </label>
            <select
              id="crop-select"
              value={inputs.cropId}
              onChange={(e) => onUpdateInputs({ cropId: e.target.value })}
              className="mt-2 block min-h-[42px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-900 transition-colors focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {CROP_PROFILES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.category})
                </option>
              ))}
            </select>
            <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              {crop.agronomyNote}
            </p>
          </div>

          {/* 2. Toprak Yapısı */}
          <div>
            <label
              htmlFor="soil-select"
              className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              <Layers className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              <span>Toprak Yapısı</span>
            </label>
            <select
              id="soil-select"
              value={inputs.soilId}
              onChange={(e) => onUpdateInputs({ soilId: e.target.value })}
              className="mt-2 block min-h-[42px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-900 transition-colors focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {SOIL_PROFILES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} — {s.waterRetentionLabel}
                </option>
              ))}
            </select>
            <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              {soil.soilNote}
            </p>
          </div>

          {/* 3. Lokasyon Seçimi & Şehir Arama / GPS */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="location-select"
                className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                <MapPin className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                <span>Tarla Lokasyonu (Canlı Hava)</span>
              </label>
              <button
                type="button"
                onClick={onUseCurrentGps}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700 hover:underline dark:text-sky-400 whitespace-nowrap shrink-0"
              >
                <Navigation className="h-3 w-3" aria-hidden="true" />
                <span>Konumumu Al</span>
              </button>
            </div>

            <select
              id="location-select"
              value={selectedLocation.id}
              onChange={(e) => {
                const found = allLocations.find((l) => l.id === e.target.value);
                if (found) onSelectLocation(found);
              }}
              className="mt-2 block min-h-[42px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-900 transition-colors focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {allLocations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name} ({loc.region})
                </option>
              ))}
            </select>

            {/* Quick City/District Search */}
            <div ref={searchBoxRef} className="relative mt-2">
              <div className="relative flex items-center">
                <Search
                  className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onFocus={() => {
                    if (searchQuery.trim().length >= 2) setSearchOpen(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setSearchOpen(false);
                    }
                  }}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  placeholder="İlçe veya şehir ara (örn. Nazilli, Polatlı)..."
                  aria-label="İlçe veya şehir ara"
                  aria-expanded={searchOpen && (searching || hasSearched)}
                  className="min-h-[36px] w-full rounded-lg border border-slate-200 bg-white pl-8 pr-8 text-xs text-slate-800 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                />
                {searchQuery.length > 0 && (
                  <button
                    type="button"
                    aria-label="Konum aramasını temizle"
                    onClick={() => {
                      setSearchQuery('');
                      setSearchResults([]);
                      setSearchOpen(false);
                      setHasSearched(false);
                      setSearchError(null);
                    }}
                    className="absolute right-2 rounded p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              {searchOpen && (searching || hasSearched) && (
                <div
                  role="listbox"
                  aria-label="Konum arama sonuçları"
                  className="absolute z-20 mt-1 w-full overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900"
                >
                  {searching ? (
                    <div className="px-3 py-2.5 text-xs text-slate-500 dark:text-slate-400">
                      Konum aranıyor...
                    </div>
                  ) : searchError ? (
                    <div className="px-3 py-2.5 text-xs text-amber-700 dark:text-amber-400">
                      {searchError}
                    </div>
                  ) : searchResults.length === 0 ? (
                    <div className="px-3 py-2.5 text-xs text-slate-500 dark:text-slate-400">
                      Eşleşen konum bulunamadı.
                    </div>
                  ) : (
                    searchResults.map((res) => (
                      <button
                        key={res.id}
                        type="button"
                        role="option"
                        onClick={() => {
                          onSelectLocation(res);
                          setSearchQuery('');
                          setSearchResults([]);
                          setSearchOpen(false);
                          setHasSearched(false);
                        }}
                        className="flex w-full items-center justify-between px-3 py-2 text-left text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <span className="font-medium">{res.name}</span>
                        <span className="font-mono text-[11px] text-slate-400">
                          {res.latitude.toFixed(2)}, {res.longitude.toFixed(2)}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Live Meteorological Data Strip */}
        <div className="mt-5 flex flex-col gap-3 border-t border-slate-100 pt-4 dark:border-slate-800 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
            <span className="font-semibold text-slate-800 dark:text-slate-100">
              Canlı Meteoroloji ({selectedLocation.name})
            </span>

            {weatherLoading ? (
              <span className="font-mono text-slate-500 dark:text-slate-400">
                Open-Meteo verisi alınıyor...
              </span>
            ) : weatherError ? (
              <span className="text-amber-700 dark:text-amber-400">{weatherError}</span>
            ) : liveWeather ? (
              <>
                <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                  <Thermometer className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                  {liveWeather.temperatureC}°C · {liveWeather.weatherLabel}
                </span>
                <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                  Bağıl Nem: %{liveWeather.humidityPct}
                </span>
                <span className="font-mono tabular-nums text-amber-700 dark:text-amber-400">
                  Işınım: {liveWeather.shortwaveRadiationWm2} W/m² ({liveWeather.estimatedPvPowerW} W PV)
                </span>
                <span className="font-mono tabular-nums text-sky-700 dark:text-sky-400">
                  24s Yağış: %{liveWeather.rainProbability24h}
                </span>
                <span className="font-mono text-[11px] tabular-nums text-slate-400">
                  Güncelleme: {liveWeather.fetchedAt}
                </span>
              </>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {manualWeatherOverride && liveWeather && inputs.apiConnected && (
              <button
                type="button"
                onClick={onSyncLiveWeather}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-800 transition-colors hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300 whitespace-nowrap shrink-0"
              >
                Canlı Meteorolojiyi Uygula
              </button>
            )}
            <button
              type="button"
              onClick={onRefreshWeather}
              disabled={weatherLoading}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${weatherLoading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Veriyi Yenile</span>
            </button>
          </div>
        </div>
      </div>

      {/* Quick Jury Test Presets */}
      <div
        className="mb-5 flex flex-wrap items-center gap-2"
        role="group"
        aria-label="Hızlı test senaryoları"
      >
        <span className="mr-1 text-xs font-medium text-slate-500 dark:text-slate-400">
          Hızlı Senaryo:
        </span>
        {PRESETS.map((preset) => {
          const isCurrent =
            inputs.soilMoisture === preset.values.soilMoisture &&
            inputs.rainProbability === preset.values.rainProbability &&
            inputs.solarPower === preset.values.solarPower &&
            inputs.apiConnected === preset.values.apiConnected;

          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onApplyPreset(preset.values)}
              className={`min-h-[36px] rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
                isCurrent
                  ? 'border-slate-900 bg-slate-900 text-white dark:border-amber-500 dark:bg-amber-500 dark:text-slate-950'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
        {/* Left: Sensor Inputs & API Toggle */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 sm:p-7 dark:border-slate-800 dark:bg-slate-900 lg:col-span-6">
          <div>
            {/* API Toggle Control */}
            <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-5 dark:border-slate-800">
              <div className="flex items-start gap-3">
                <div
                  className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                    inputs.apiConnected
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-400'
                      : 'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-400'
                  }`}
                >
                  {inputs.apiConnected ? (
                    <Wifi className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <WifiOff className="h-4 w-4" aria-hidden="true" />
                  )}
                </div>
                <div>
                  <label
                    htmlFor="api-toggle"
                    className="block text-sm font-semibold text-slate-900 dark:text-slate-100"
                  >
                    Hava Tahmini API Bağlantısı
                  </label>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {inputs.apiConnected
                      ? `Açık · ${selectedLocation.name} canlı hava verisi aktif`
                      : 'Kesik · Safe Mode (Yalnızca toprak nemi sensörü)'}
                  </p>
                </div>
              </div>

              <button
                id="api-toggle"
                type="button"
                role="switch"
                aria-checked={inputs.apiConnected}
                onClick={() => onUpdateInputs({ apiConnected: !inputs.apiConnected })}
                className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
                  inputs.apiConnected
                    ? 'border-emerald-600 bg-emerald-600'
                    : 'border-amber-500 bg-amber-500'
                }`}
              >
                <span className="sr-only">
                  Hava Tahmini API Bağlantısı ({inputs.apiConnected ? 'Açık' : 'Kesik'})
                </span>
                <span
                  className={`inline-block h-6 w-6 transform rounded-full bg-white shadow-sm transition-transform duration-150 ${
                    inputs.apiConnected ? 'translate-x-7' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Safe Mode Explicit Banner */}
            {!inputs.apiConnected && (
              <div
                role="status"
                className="mt-4 flex items-center gap-2.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-300"
              >
                <ShieldAlert
                  className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
                  aria-hidden="true"
                />
                <span>Güvenli Mod: Yalnızca Nem Sensörü Aktif</span>
              </div>
            )}

            {/* 3 Interactive Sliders */}
            <div className="mt-6 space-y-7">
              {/* Slider 1: Toprak Nemi (%) */}
              <div>
                <div className="mb-2.5 flex items-baseline justify-between gap-4">
                  <label
                    htmlFor="soil-moisture-slider"
                    className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100"
                  >
                    <Droplets className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                    <span>Toprak Nemi (%)</span>
                  </label>
                  <span className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
                    %{inputs.soilMoisture}
                  </span>
                </div>
                <input
                  id="soil-moisture-slider"
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={inputs.soilMoisture}
                  onChange={(e) => onUpdateInputs({ soilMoisture: Number(e.target.value) })}
                  style={{ background: moistureTrack }}
                  className="soldamla-slider text-sky-600"
                />
                <div className="mt-2 flex items-center justify-between font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                  <span>%0 Kuru</span>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    &lt;%{startThreshold} Başlat · ≥%{stopThreshold} Durdur
                  </span>
                  <span>%100 Doygun</span>
                </div>
              </div>

              {/* Slider 2: 24 Saatlik Yağış Olasılığı (%) */}
              <div className={!inputs.apiConnected ? 'opacity-50 transition-opacity' : 'transition-opacity'}>
                <div className="mb-2.5 flex items-baseline justify-between gap-4">
                  <label
                    htmlFor="rain-prob-slider"
                    className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100"
                  >
                    <CloudRain className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                    <span>24 Saatlik Yağış Olasılığı (%)</span>
                  </label>
                  <span className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
                    %{inputs.rainProbability}
                  </span>
                </div>
                <input
                  id="rain-prob-slider"
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  disabled={!inputs.apiConnected}
                  value={inputs.rainProbability}
                  onChange={(e) => onUpdateInputs({ rainProbability: Number(e.target.value) }, true)}
                  style={{ background: rainTrack }}
                  className="soldamla-slider text-sky-600 disabled:cursor-not-allowed"
                />
                <div className="mt-2 flex items-center justify-between font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                  <span>%0 Açık</span>
                  <span className="font-semibold text-sky-700 dark:text-sky-400">
                    {inputs.apiConnected ? '≥%40 Yağış Ertelemesi' : 'Güvenli Modda Devre Dışı'}
                  </span>
                  <span>%100 Sağanak</span>
                </div>
              </div>

              {/* Slider 3: Güneş Üretimi / PV Gücü (W) */}
              <div className={!inputs.apiConnected ? 'opacity-50 transition-opacity' : 'transition-opacity'}>
                <div className="mb-2.5 flex items-baseline justify-between gap-4">
                  <label
                    htmlFor="solar-power-slider"
                    className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100"
                  >
                    <Sun className="h-4 w-4 text-amber-500" aria-hidden="true" />
                    <span>Güneş Üretimi / PV Gücü (W)</span>
                  </label>
                  <span className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
                    {inputs.solarPower} <span className="text-sm font-medium text-slate-500">W</span>
                  </span>
                </div>
                <input
                  id="solar-power-slider"
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  disabled={!inputs.apiConnected}
                  value={inputs.solarPower}
                  onChange={(e) => onUpdateInputs({ solarPower: Number(e.target.value) }, true)}
                  style={{ background: solarTrack }}
                  className="soldamla-slider text-amber-500 disabled:cursor-not-allowed"
                />
                <div className="mt-2 flex items-center justify-between font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                  <span>0 W Gece</span>
                  <span className="font-semibold text-amber-700 dark:text-amber-400">
                    {inputs.apiConnected ? '>40 W Doğrudan Pompa Gücü' : 'Güvenli Modda Bypass'}
                  </span>
                  <span>100 W Tepe</span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 border-t border-slate-100 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            Aktif Profil:{' '}
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {crop.name} · {soil.name}
            </span>{' '}
            ({wasPumpActive ? `%${stopThreshold} hedefine kadar sürdürülür` : `%${startThreshold} altında tetiklenir`})
          </div>
        </div>

        {/* Right: High-Contrast Dark ESP32 Decision Console */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900 p-5 text-slate-100 sm:p-7 dark:bg-[#0D1424] lg:col-span-6">
          <div>
            {/* Unboxed Metadata Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span className="font-mono">
                {evaluation.cropName} · {evaluation.soilName}
              </span>
              <span className="font-mono tabular-nums">
                {evaluation.safeMode ? 'Mod: Güvenli (Yerel)' : `Lokasyon: ${selectedLocation.name}`}
              </span>
            </div>

            {/* Primary Decision Status Box */}
            <div
              role="status"
              aria-live="polite"
              className={`mt-4 rounded-xl border p-4 sm:p-5 transition-colors duration-200 ${toneStyle.border} ${toneStyle.surface}`}
            >
              <div className="flex items-start gap-3">
                <StatusIcon className={`mt-0.5 h-6 w-6 shrink-0 ${toneStyle.text}`} aria-hidden="true" />
                <div>
                  <div className="text-[11px] font-medium tracking-wide text-slate-400">
                    Anlık Karar Durumu
                  </div>
                  <h3 className={`mt-1 text-lg font-bold tracking-tight sm:text-xl ${toneStyle.text}`}>
                    {evaluation.statusLabel}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-200">
                    {evaluation.reasoning}
                  </p>
                </div>
              </div>
            </div>

            {/* Hardware Output Strip */}
            <div className="mt-5 grid grid-cols-2 divide-x divide-slate-800 rounded-lg border border-slate-800 bg-slate-950/60">
              <div className="p-3.5">
                <div className="text-[11px] text-slate-400">Röle / Pompa Çıkışı</div>
                <div className="mt-1 flex items-center gap-2 font-mono text-sm font-semibold text-slate-100">
                  <Zap
                    className={`h-3.5 w-3.5 ${
                      evaluation.pumpActive ? 'text-emerald-400' : 'text-slate-500'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{evaluation.pumpActive ? 'AÇIK' : 'KAPALI'}</span>
                </div>
              </div>
              <div className="p-3.5">
                <div className="text-[11px] text-slate-400">INA219 Pompa Akımı</div>
                <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-slate-100">
                  {evaluation.pumpCurrentAmp.toFixed(2)} A
                </div>
              </div>
            </div>

            {/* Condition Evaluation Breakdown */}
            <div className="mt-5 divide-y divide-slate-800/90 border-t border-b border-slate-800">
              {evaluation.checks.map((check) => (
                <div
                  key={check.id}
                  className="flex items-center justify-between gap-3 py-3 text-xs"
                >
                  <div>
                    <div className="font-medium text-slate-200">{check.label}</div>
                    <div className="mt-0.5 font-mono text-[11px] text-slate-400">{check.detail}</div>
                  </div>
                  <span
                    className={`font-mono font-semibold whitespace-nowrap shrink-0 ${
                      check.passed === true
                        ? 'text-emerald-400'
                        : check.passed === false
                        ? 'text-amber-400'
                        : 'text-slate-500'
                    }`}
                  >
                    {check.passed === true
                      ? '● Uygun'
                      : check.passed === false
                      ? '▲ Tetik/Sınır'
                      : '— Bypass'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Push to Telemetry Table Action */}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-xs text-slate-400">{toneStyle.relayLabel}</span>
            <button
              type="button"
              onClick={onLogTelemetry}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {justLogged ? 'Telemetriye Eklendi' : 'Telemetri Kaydına Ekle'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
