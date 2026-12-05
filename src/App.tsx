import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { ArrowDown, Moon, Sun } from 'lucide-react';
import {
  DEFAULT_SIMULATOR_INPUTS,
  INITIAL_TELEMETRY_LOGS,
  LOCATION_PRESETS,
  LocationOption,
  SimulatorInputs,
  TelemetryLogRow,
  computeHysteresisBounds,
  evaluateEsp32Decision,
} from './data/solDamlaEngine';
import { LiveWeatherData, fetchLiveWeatherForLocation } from './services/weatherService';
import { DecisionSimulator } from './components/DecisionSimulator';
import { PerformanceComparison } from './components/PerformanceComparison';
import { TelemetryLogs } from './components/TelemetryLogs';

function formatCurrentTime(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

interface SimulatorState {
  inputs: SimulatorInputs;
  hysteresisActive: boolean;
  manualWeatherOverride: boolean;
}

type SimulatorAction =
  | {
      type: 'UPDATE_INPUTS';
      partial: Partial<SimulatorInputs>;
      isWeatherSlider?: boolean;
      liveWeather: LiveWeatherData | null;
    }
  | {
      type: 'APPLY_LIVE_WEATHER';
      weather: LiveWeatherData;
      force?: boolean;
    }
  | {
      type: 'APPLY_PRESET';
      preset: Omit<SimulatorInputs, 'cropId' | 'soilId'>;
    }
  | {
      type: 'RESET';
      liveWeather: LiveWeatherData | null;
    };

function resolveHysteresis(nextInputs: SimulatorInputs, prevLatch: boolean): boolean {
  const { startThreshold, stopThreshold } = computeHysteresisBounds(
    nextInputs.cropId,
    nextInputs.soilId
  );
  if (nextInputs.soilMoisture >= stopThreshold) return false;
  if (nextInputs.soilMoisture < startThreshold) return true;
  return prevLatch;
}

function simulatorReducer(state: SimulatorState, action: SimulatorAction): SimulatorState {
  switch (action.type) {
    case 'UPDATE_INPUTS': {
      const nextManualOverride = action.isWeatherSlider ? true : state.manualWeatherOverride;
      let nextInputs: SimulatorInputs = { ...state.inputs, ...action.partial };

      if (action.partial.apiConnected === true && action.liveWeather && !nextManualOverride) {
        nextInputs = {
          ...nextInputs,
          rainProbability: action.liveWeather.rainProbability24h,
          solarPower: action.liveWeather.estimatedPvPowerW,
        };
      }

      return {
        inputs: nextInputs,
        hysteresisActive: resolveHysteresis(nextInputs, state.hysteresisActive),
        manualWeatherOverride: nextManualOverride,
      };
    }

    case 'APPLY_LIVE_WEATHER': {
      if (!action.force && !state.inputs.apiConnected) {
        return state;
      }
      const nextInputs: SimulatorInputs = {
        ...state.inputs,
        apiConnected: action.force ? true : state.inputs.apiConnected,
        rainProbability: action.weather.rainProbability24h,
        solarPower: action.weather.estimatedPvPowerW,
      };
      return {
        inputs: nextInputs,
        hysteresisActive: resolveHysteresis(nextInputs, state.hysteresisActive),
        manualWeatherOverride: false,
      };
    }

    case 'APPLY_PRESET': {
      const nextInputs: SimulatorInputs = {
        ...state.inputs,
        ...action.preset,
      };
      const { startThreshold } = computeHysteresisBounds(nextInputs.cropId, nextInputs.soilId);
      return {
        inputs: nextInputs,
        hysteresisActive: nextInputs.soilMoisture < startThreshold,
        manualWeatherOverride: true,
      };
    }

    case 'RESET': {
      const baseInputs: SimulatorInputs = action.liveWeather
        ? {
            ...DEFAULT_SIMULATOR_INPUTS,
            rainProbability: action.liveWeather.rainProbability24h,
            solarPower: action.liveWeather.estimatedPvPowerW,
          }
        : DEFAULT_SIMULATOR_INPUTS;
      return {
        inputs: baseInputs,
        hysteresisActive: true,
        manualWeatherOverride: false,
      };
    }

    default:
      return state;
  }
}

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [simState, dispatch] = useReducer(simulatorReducer, {
    inputs: DEFAULT_SIMULATOR_INPUTS,
    hysteresisActive: true,
    manualWeatherOverride: false,
  });

  const [logs, setLogs] = useState<TelemetryLogRow[]>(INITIAL_TELEMETRY_LOGS);
  const [liveStreamEnabled, setLiveStreamEnabled] = useState<boolean>(false);
  const [justLogged, setJustLogged] = useState<boolean>(false);

  const [selectedLocation, setSelectedLocation] = useState<LocationOption>(LOCATION_PRESETS[0]);
  const [customLocations, setCustomLocations] = useState<LocationOption[]>([]);
  const [liveWeather, setLiveWeather] = useState<LiveWeatherData | null>(null);
  const [weatherLoading, setWeatherLoading] = useState<boolean>(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  const fetchAbortRef = useRef<AbortController | null>(null);
  const logSeqRef = useRef<number>(0);
  const logTimeoutRef = useRef<number | null>(null);
  const latestSimRef = useRef(simState);
  latestSimRef.current = simState;

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  const loadWeather = useCallback(async (loc: LocationOption, applyToSliders: boolean) => {
    if (fetchAbortRef.current) {
      fetchAbortRef.current.abort();
    }
    const controller = new AbortController();
    fetchAbortRef.current = controller;

    setWeatherLoading(true);
    setWeatherError(null);

    try {
      const weather = await fetchLiveWeatherForLocation(
        loc.latitude,
        loc.longitude,
        controller.signal
      );
      if (controller.signal.aborted) return;

      setLiveWeather(weather);
      if (applyToSliders) {
        dispatch({ type: 'APPLY_LIVE_WEATHER', weather });
      }
    } catch {
      if (!controller.signal.aborted) {
        setWeatherError(
          'Canlı meteoroloji servisine şu an ulaşılamıyor; son geçerli değerler korunuyor.'
        );
      }
    } finally {
      if (!controller.signal.aborted) {
        setWeatherLoading(false);
      }
    }
  }, []);

  // Fetch live meteorological data whenever selected location changes
  useEffect(() => {
    loadWeather(selectedLocation, true);
    return () => {
      if (fetchAbortRef.current) {
        fetchAbortRef.current.abort();
      }
    };
  }, [selectedLocation, loadWeather]);

  const evaluation = useMemo(
    () => evaluateEsp32Decision(simState.inputs, simState.hysteresisActive),
    [simState.inputs, simState.hysteresisActive]
  );

  const handleUpdateInputs = useCallback(
    (partial: Partial<SimulatorInputs>, isWeatherSlider = false) => {
      dispatch({
        type: 'UPDATE_INPUTS',
        partial,
        isWeatherSlider,
        liveWeather,
      });
    },
    [liveWeather]
  );

  const handleSelectLocation = useCallback((loc: LocationOption) => {
    const inPresets = LOCATION_PRESETS.some((p) => p.id === loc.id);
    if (!inPresets) {
      setCustomLocations((prev) => {
        const exists = prev.some((c) => c.id === loc.id);
        return exists ? prev : [loc, ...prev].slice(0, 5);
      });
    }
    setSelectedLocation(loc);
  }, []);

  const handleUseCurrentGps = useCallback(() => {
    if (!navigator.geolocation) {
      setWeatherError('Tarayıcınız konum servisini desteklemiyor.');
      return;
    }
    setWeatherLoading(true);
    setWeatherError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const gpsLoc: LocationOption = {
          id: `gps-${pos.coords.latitude.toFixed(2)}-${pos.coords.longitude.toFixed(2)}`,
          name: 'Mevcut GPS Konumunuz',
          region: `${pos.coords.latitude.toFixed(2)}°K, ${pos.coords.longitude.toFixed(2)}°D`,
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        };
        handleSelectLocation(gpsLoc);
      },
      () => {
        setWeatherLoading(false);
        setWeatherError('Konum izni alınamadı; listeden bir lokasyon seçebilirsiniz.');
      },
      { timeout: 8000 }
    );
  }, [handleSelectLocation]);

  const handleSyncLiveWeather = useCallback(() => {
    if (!liveWeather) return;
    dispatch({ type: 'APPLY_LIVE_WEATHER', weather: liveWeather, force: true });
  }, [liveWeather]);

  const handleApplyPreset = useCallback(
    (preset: Omit<SimulatorInputs, 'cropId' | 'soilId'>) => {
      dispatch({ type: 'APPLY_PRESET', preset });
    },
    []
  );

  const handleReset = useCallback(() => {
    if (selectedLocation.id !== LOCATION_PRESETS[0].id) {
      dispatch({ type: 'RESET', liveWeather: null });
      setSelectedLocation(LOCATION_PRESETS[0]);
    } else {
      dispatch({ type: 'RESET', liveWeather });
      loadWeather(LOCATION_PRESETS[0], true);
    }
  }, [selectedLocation.id, liveWeather, loadWeather]);

  const appendTelemetryRow = useCallback((sampleInputs: SimulatorInputs, latch: boolean) => {
    const sampleEval = evaluateEsp32Decision(sampleInputs, latch);
    logSeqRef.current += 1;
    const newRow: TelemetryLogRow = {
      id: `log-${Date.now()}-${logSeqRef.current}`,
      timestamp: formatCurrentTime(),
      soilMoisture: sampleInputs.soilMoisture,
      solarPower: sampleInputs.solarPower,
      pumpCurrent: sampleEval.pumpCurrentAmp,
      decisionStatus: sampleEval.safeMode
        ? `${sampleEval.statusLabel} · Güvenli Mod`
        : sampleEval.statusLabel,
      tone: sampleEval.tone,
      safeMode: sampleEval.safeMode,
    };
    setLogs((prev) => [newRow, ...prev].slice(0, 20));
  }, []);

  const handleLogCurrentState = useCallback(() => {
    appendTelemetryRow(simState.inputs, simState.hysteresisActive);
    setJustLogged(true);
    if (logTimeoutRef.current !== null) {
      window.clearTimeout(logTimeoutRef.current);
    }
    logTimeoutRef.current = window.setTimeout(() => setJustLogged(false), 1800);
  }, [appendTelemetryRow, simState.inputs, simState.hysteresisActive]);

  useEffect(() => {
    return () => {
      if (logTimeoutRef.current !== null) {
        window.clearTimeout(logTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!liveStreamEnabled) return;
    const intervalId = window.setInterval(() => {
      const { inputs, hysteresisActive } = latestSimRef.current;
      const jitterMoisture = Math.min(
        100,
        Math.max(0, inputs.soilMoisture + Math.round((Math.random() - 0.5) * 2))
      );
      const jitterSolar = Math.min(
        100,
        Math.max(0, inputs.solarPower + Math.round((Math.random() - 0.5) * 4))
      );
      appendTelemetryRow(
        {
          ...inputs,
          soilMoisture: jitterMoisture,
          solarPower: jitterSolar,
        },
        hysteresisActive
      );
    }, 4000);

    return () => window.clearInterval(intervalId);
  }, [liveStreamEnabled, appendTelemetryRow]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-[#090D16] dark:text-slate-100">
      {/* Three-Zone Top Bar */}
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0D1424]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          {/* Zone 1: Single-element brand wordmark */}
          <a
            href="#"
            className="text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 dark:text-slate-50"
          >
            SolDamla
          </a>

          {/* Zone 2: Concise single-line navigation links */}
          <nav
            aria-label="Ana menü"
            className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex dark:text-slate-300"
          >
            <a
              href="#simulator"
              className="hover:text-slate-900 hover:underline hover:underline-offset-4 whitespace-nowrap shrink-0 dark:hover:text-white"
            >
              Karar Motoru
            </a>
            <a
              href="#performance"
              className="hover:text-slate-900 hover:underline hover:underline-offset-4 whitespace-nowrap shrink-0 dark:hover:text-white"
            >
              A/B Analiz
            </a>
            <a
              href="#telemetry"
              className="hover:text-slate-900 hover:underline hover:underline-offset-4 whitespace-nowrap shrink-0 dark:hover:text-white"
            >
              Telemetri
            </a>
          </nav>

          {/* Zone 3: Single primary action (Light/Dark theme switch) */}
          <button
            type="button"
            onClick={() => setDarkMode((prev) => !prev)}
            aria-label={darkMode ? 'Açık temaya geç' : 'Koyu temaya geç'}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            {darkMode ? (
              <>
                <Sun className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                <span>Açık Tema</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-slate-700" aria-hidden="true" />
                <span>Koyu Tema</span>
              </>
            )}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-14 px-4 py-8 sm:space-y-16 sm:px-6 sm:py-12">
        {/* Focused Agritech Hero Summary */}
        <section className="border-b border-slate-200 pb-8 dark:border-slate-800">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Güneş Enerjili Otonom Sulama · ESP32 &amp; INA219 Kontrol Paneli
              </p>
              <h1 className="mt-2 text-balance text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-slate-50">
                Hava Tahminli ve Güneş Senkronlu Otonom Tarımsal Sulama
              </h1>
              <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
                Bitki türü ve toprak yapısına göre kalibre edilen nem histerezisi, canlı
                lokasyon yağış tahmini ve anlık PV üretimini birleştirerek sulamayı en
                verimli anda başlatan otonom karar motoru.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <a
                href="#simulator"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 whitespace-nowrap shrink-0 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
              >
                <span>Karar Motorunu Test Et</span>
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </section>

        {/* Module 1: Interactive ESP32 Decision Simulator */}
        <DecisionSimulator
          inputs={simState.inputs}
          evaluation={evaluation}
          wasPumpActive={simState.hysteresisActive}
          selectedLocation={selectedLocation}
          customLocations={customLocations}
          liveWeather={liveWeather}
          weatherLoading={weatherLoading}
          weatherError={weatherError}
          manualWeatherOverride={simState.manualWeatherOverride}
          onUpdateInputs={handleUpdateInputs}
          onSelectLocation={handleSelectLocation}
          onUseCurrentGps={handleUseCurrentGps}
          onRefreshWeather={() => loadWeather(selectedLocation, !simState.manualWeatherOverride)}
          onSyncLiveWeather={handleSyncLiveWeather}
          onApplyPreset={handleApplyPreset}
          onReset={handleReset}
          onLogTelemetry={handleLogCurrentState}
          justLogged={justLogged}
        />

        {/* Module 2: A/B Performance & Monte Carlo Savings Comparison */}
        <PerformanceComparison />

        {/* Module 3: ESP32 + INA219 Hardware Telemetry Table */}
        <TelemetryLogs
          logs={logs}
          liveStreamEnabled={liveStreamEnabled}
          onToggleLiveStream={() => setLiveStreamEnabled((prev) => !prev)}
        />
      </main>

      {/* Clean Footer */}
      <footer className="mt-8 border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0D1424]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-center text-xs text-slate-600 sm:flex-row sm:px-6 sm:text-left dark:text-slate-400">
          <p className="font-medium text-slate-800 dark:text-slate-200">
            SolDamla · İYTE Enerji Sistemleri Mühendisliği · T3 Vakfı Ideathon
          </p>
          <p className="font-mono tabular-nums">
            Histerezis ({evaluation.cropName} · {evaluation.soilName}): &lt;%{evaluation.startThreshold} Başlat / ≥%{evaluation.stopThreshold} Durdur · PV: &gt;40 W
          </p>
        </div>
      </footer>
    </div>
  );
}
