export type DecisionTone = 'active' | 'solar-wait' | 'rain-wait' | 'stopped';

export interface CropProfile {
  id: string;
  name: string;
  category: string;
  baseStartMoisture: number; // % below which irrigation starts
  baseStopMoisture: number; // % at/above which irrigation stops
  agronomyNote: string;
}

export interface SoilProfile {
  id: string;
  name: string;
  waterRetentionLabel: string;
  startOffset: number;
  stopOffset: number;
  soilNote: string;
}

export interface LocationOption {
  id: string;
  name: string;
  region: string;
  latitude: number;
  longitude: number;
}

export interface SimulatorInputs {
  soilMoisture: number; // 0-100 (%)
  rainProbability: number; // 0-100 (%)
  solarPower: number; // 0-100 (W)
  apiConnected: boolean;
  cropId: string;
  soilId: string;
}

export interface DecisionEvaluation {
  statusLabel: string;
  shortCategory: 'Pompa Aktif' | 'Ertelendi' | 'Durduruldu';
  tone: DecisionTone;
  pumpActive: boolean;
  pumpCurrentAmp: number;
  reasoning: string;
  safeMode: boolean;
  startThreshold: number;
  stopThreshold: number;
  cropName: string;
  soilName: string;
  checks: {
    id: string;
    label: string;
    detail: string;
    passed: boolean | null;
  }[];
}

export interface ScenarioBenchmark {
  id: string;
  label: string;
  rainRate: string;
  solDamlaWaterL: number;
  timerWaterL: number;
  waterSavedPct: number;
  solDamlaSolarMatchPct: number;
  timerSolarMatchPct: number;
}

export interface TelemetryLogRow {
  id: string;
  timestamp: string;
  soilMoisture: number;
  solarPower: number;
  pumpCurrent: number;
  decisionStatus: string;
  tone: DecisionTone;
  safeMode?: boolean;
}

export const CROP_PROFILES: CropProfile[] = [
  {
    id: 'domates',
    name: 'Domates',
    category: 'Yazlık Sebze',
    baseStartMoisture: 50,
    baseStopMoisture: 75,
    agronomyNote: 'Meyve tutumu döneminde düzenli nem ister; ani nem dalgalanması çatlamayı artırır.',
  },
  {
    id: 'biber',
    name: 'Biber',
    category: 'Yazlık Sebze',
    baseStartMoisture: 52,
    baseStopMoisture: 76,
    agronomyNote: 'Yüzeysel kök yapısı nedeniyle üst toprak katmanında dengeli nem gerektirir.',
  },
  {
    id: 'patlican',
    name: 'Patlıcan',
    category: 'Yazlık Sebze',
    baseStartMoisture: 50,
    baseStopMoisture: 74,
    agronomyNote: 'Sıcak dönemde yüksek terleme gösterir; orta-yüksek nem bandında verim artar.',
  },
  {
    id: 'misir',
    name: 'Mısır',
    category: 'Tarla Bitkisi',
    baseStartMoisture: 46,
    baseStopMoisture: 72,
    agronomyNote: 'Tepe püskülü ve dane dolumu döneminde derin kök bölgesini nemli tutmak kritiktir.',
  },
  {
    id: 'salatalik',
    name: 'Salatalık',
    category: 'Yazlık Sebze',
    baseStartMoisture: 55,
    baseStopMoisture: 80,
    agronomyNote: 'Yüksek su tüketimli bir ekin olup nem %55 altına düştüğünde hızlı stres gösterir.',
  },
  {
    id: 'uzum',
    name: 'Üzüm (Bağ)',
    category: 'Çok Yıllık / Bağ',
    baseStartMoisture: 38,
    baseStopMoisture: 62,
    agronomyNote: 'Derin köklü ve kuraklığa dayanıklıdır; kontrollü düşük nem şeker birikimini destekler.',
  },
  {
    id: 'cilek',
    name: 'Çilek',
    category: 'Meyve / Örtüaltı',
    baseStartMoisture: 58,
    baseStopMoisture: 82,
    agronomyNote: 'Çok sığ kök yapısına sahiptir; sık ve yüksek nemli kök bölgesi ister.',
  },
  {
    id: 'zeytin',
    name: 'Zeytin',
    category: 'Akdeniz Ağacı',
    baseStartMoisture: 35,
    baseStopMoisture: 58,
    agronomyNote: 'Düşük su talepli Akdeniz bitkisi; aşırı sulama kök havalanmasını bozar.',
  },
];

export const SOIL_PROFILES: SoilProfile[] = [
  {
    id: 'tinli',
    name: 'Tınlı Toprak',
    waterRetentionLabel: 'Dengeli Su Tutma',
    startOffset: 0,
    stopOffset: 0,
    soilNote: 'İdeal kum-mil-kil dengesi sayesinde standart histerezis eşikleri doğrudan uygulanır.',
  },
  {
    id: 'kumlu',
    name: 'Kumlu Toprak',
    waterRetentionLabel: 'Hızlı Drenaj · Düşük Tutma',
    startOffset: 4,
    stopOffset: -4,
    soilNote: 'Su hızla süzülür; erken sulama başlatılır (%+4) ve derine sızmayı önlemek için erken durdurulur.',
  },
  {
    id: 'killi',
    name: 'Killi Toprak',
    waterRetentionLabel: 'Yavaş Drenaj · Yüksek Tutma',
    startOffset: -4,
    stopOffset: -2,
    soilNote: 'Suyu uzun süre tutar; kök boğulmasını önlemek için daha düşük nemde tetiklenir.',
  },
  {
    id: 'killi_tinli',
    name: 'Killi-Tınlı Toprak',
    waterRetentionLabel: 'Orta-Yüksek Su Tutma',
    startOffset: -2,
    stopOffset: 0,
    soilNote: 'Yüksek tarla kapasitesi sunar; başlangıç eşiği hafif düşürülerek su tasarrufu artırılır.',
  },
  {
    id: 'kirecli',
    name: 'Kireçli / Taşlı Toprak',
    waterRetentionLabel: 'Orta-Düşük Su Tutma',
    startOffset: 2,
    stopOffset: -2,
    soilNote: 'Geçirgenliği yüksektir; daha sık ve kontrollü dozlarda sulama aralığı uygulanır.',
  },
];

export const LOCATION_PRESETS: LocationOption[] = [
  {
    id: 'urla',
    name: 'İzmir · Urla (İYTE)',
    region: 'Ege',
    latitude: 38.3228,
    longitude: 26.6392,
  },
  {
    id: 'salihli',
    name: 'Manisa · Salihli',
    region: 'Ege',
    latitude: 38.4831,
    longitude: 28.1394,
  },
  {
    id: 'kumluca',
    name: 'Antalya · Kumluca',
    region: 'Akdeniz',
    latitude: 36.3694,
    longitude: 30.2869,
  },
  {
    id: 'cukurova',
    name: 'Adana · Çukurova',
    region: 'Akdeniz',
    latitude: 37.0,
    longitude: 35.3213,
  },
  {
    id: 'cumra',
    name: 'Konya · Çumra',
    region: 'İç Anadolu',
    latitude: 37.5736,
    longitude: 32.7742,
  },
  {
    id: 'harran',
    name: 'Şanlıurfa · Harran',
    region: 'Güneydoğu Anadolu',
    latitude: 36.8608,
    longitude: 39.0314,
  },
  {
    id: 'karacabey',
    name: 'Bursa · Karacabey',
    region: 'Marmara',
    latitude: 40.2139,
    longitude: 28.3611,
  },
  {
    id: 'malkara',
    name: 'Tekirdağ · Malkara',
    region: 'Trakya',
    latitude: 40.89,
    longitude: 26.9011,
  },
];

export function computeHysteresisBounds(cropId: string, soilId: string): {
  crop: CropProfile;
  soil: SoilProfile;
  startThreshold: number;
  stopThreshold: number;
} {
  const crop = CROP_PROFILES.find((c) => c.id === cropId) ?? CROP_PROFILES[0];
  const soil = SOIL_PROFILES.find((s) => s.id === soilId) ?? SOIL_PROFILES[0];

  const startThreshold = Math.min(70, Math.max(25, crop.baseStartMoisture + soil.startOffset));
  const stopThreshold = Math.min(
    92,
    Math.max(startThreshold + 12, crop.baseStopMoisture + soil.stopOffset)
  );

  return { crop, soil, startThreshold, stopThreshold };
}

export const DEFAULT_SIMULATOR_INPUTS: SimulatorInputs = {
  soilMoisture: 42,
  rainProbability: 10,
  solarPower: 85,
  apiConnected: true,
  cropId: 'domates',
  soilId: 'tinli',
};

export function evaluateEsp32Decision(
  inputs: SimulatorInputs,
  wasPumpActive: boolean
): DecisionEvaluation {
  const { soilMoisture, rainProbability, solarPower, apiConnected, cropId, soilId } = inputs;
  const { crop, soil, startThreshold, stopThreshold } = computeHysteresisBounds(cropId, soilId);

  const calcPumpCurrent = (pv: number) =>
    Number((2.15 + Math.min(Math.max(pv, 40), 100) * 0.011).toFixed(2));

  if (!apiConnected) {
    if (soilMoisture >= stopThreshold) {
      return {
        statusLabel: 'DURDURULDU (Hedef Neme Ulaşıldı)',
        shortCategory: 'Durduruldu',
        tone: 'stopped',
        pumpActive: false,
        pumpCurrentAmp: 0,
        safeMode: true,
        startThreshold,
        stopThreshold,
        cropName: crop.name,
        soilName: soil.name,
        reasoning: `Güvenli Mod aktif: Hava tahmini API bağlantısı kesik. ${crop.name} (${soil.name}) için üst histerezis sınırına (≥ %${stopThreshold}) ulaşıldığından pompa durduruldu.`,
        checks: [
          {
            id: 'moisture',
            label: `Toprak Nemi Histerezisi (${crop.name})`,
            detail: `%${soilMoisture} ≥ %${stopThreshold} durdurma eşiği`,
            passed: false,
          },
          {
            id: 'rain',
            label: '24s Yağış Tahmini API',
            detail: 'Bağlantı kesik — devre dışı',
            passed: null,
          },
          {
            id: 'pv',
            label: 'PV Güç Kilidi (INA219)',
            detail: 'Güvenli Modda yerel röle öncelikli',
            passed: null,
          },
        ],
      };
    }

    if (soilMoisture < startThreshold) {
      const current = calcPumpCurrent(Math.max(solarPower, 45));
      return {
        statusLabel: 'POMPA AKTİF (Sulama Başladı)',
        shortCategory: 'Pompa Aktif',
        tone: 'active',
        pumpActive: true,
        pumpCurrentAmp: current,
        safeMode: true,
        startThreshold,
        stopThreshold,
        cropName: crop.name,
        soilName: soil.name,
        reasoning: `Güvenli Mod aktif: API kesik olduğundan karar yalnızca nem sensörüne göre verildi. Toprak nemi %${soilMoisture} (< %${startThreshold} ${crop.name} · ${soil.name} eşiği) olduğu için sulama başlatıldı.`,
        checks: [
          {
            id: 'moisture',
            label: `Toprak Nemi Histerezisi (${crop.name})`,
            detail: `%${soilMoisture} < %${startThreshold} başlatma eşiği`,
            passed: true,
          },
          {
            id: 'rain',
            label: '24s Yağış Tahmini API',
            detail: 'Bağlantı kesik — devre dışı',
            passed: null,
          },
          {
            id: 'pv',
            label: 'PV Güç Kilidi (INA219)',
            detail: 'Güvenli Modda bypass edildi',
            passed: null,
          },
        ],
      };
    }

    if (wasPumpActive) {
      const current = calcPumpCurrent(Math.max(solarPower, 45));
      return {
        statusLabel: 'POMPA AKTİF (Sulama Başladı)',
        shortCategory: 'Pompa Aktif',
        tone: 'active',
        pumpActive: true,
        pumpCurrentAmp: current,
        safeMode: true,
        startThreshold,
        stopThreshold,
        cropName: crop.name,
        soilName: soil.name,
        reasoning: `Güvenli Mod histerezisi: Toprak nemi %${soilMoisture} (%${startThreshold}–%${stopThreshold} bandı). Pompa aktif döngüde olduğundan %${stopThreshold} hedefine kadar sulama devam ediyor.`,
        checks: [
          {
            id: 'moisture',
            label: `Toprak Nemi Histerezisi (${crop.name})`,
            detail: `%${soilMoisture} (%${startThreshold}–%${stopThreshold} aktif sürdürme)`,
            passed: true,
          },
          {
            id: 'rain',
            label: '24s Yağış Tahmini API',
            detail: 'Bağlantı kesik — devre dışı',
            passed: null,
          },
          {
            id: 'pv',
            label: 'PV Güç Kilidi (INA219)',
            detail: 'Güvenli Modda bypass edildi',
            passed: null,
          },
        ],
      };
    }

    return {
      statusLabel: 'DURDURULDU (Histerezis Bekleme Bandı)',
      shortCategory: 'Durduruldu',
      tone: 'stopped',
      pumpActive: false,
      pumpCurrentAmp: 0,
      safeMode: true,
      startThreshold,
      stopThreshold,
      cropName: crop.name,
      soilName: soil.name,
      reasoning: `Güvenli Mod histerezisi: Toprak nemi %${soilMoisture} (%${startThreshold}–%${stopThreshold} koruma bandı). Nem %${startThreshold} altına inmeden pompa devreye alınmaz.`,
      checks: [
        {
          id: 'moisture',
          label: `Toprak Nemi Histerezisi (${crop.name})`,
          detail: `%${soilMoisture} (%${startThreshold}–%${stopThreshold} bekleme bandı)`,
          passed: false,
        },
        {
          id: 'rain',
          label: '24s Yağış Tahmini API',
          detail: 'Bağlantı kesik — devre dışı',
          passed: null,
        },
        {
          id: 'pv',
          label: 'PV Güç Kilidi (INA219)',
          detail: 'Güvenli Modda bypass edildi',
          passed: null,
        },
      ],
    };
  }

  // API Connected Mode
  const rainOk = rainProbability < 40;
  const pvOk = solarPower > 40;

  if (soilMoisture >= stopThreshold) {
    return {
      statusLabel: 'DURDURULDU (Hedef Neme Ulaşıldı)',
      shortCategory: 'Durduruldu',
      tone: 'stopped',
      pumpActive: false,
      pumpCurrentAmp: 0,
      safeMode: false,
      startThreshold,
      stopThreshold,
      cropName: crop.name,
      soilName: soil.name,
      reasoning: `Toprak nemi %${soilMoisture} ile ${crop.name} (${soil.name}) üst hedefine (≥ %${stopThreshold}) ulaştı. Kök bölgesinde ideal nem sağlandığı için pompa durduruldu.`,
      checks: [
        {
          id: 'moisture',
          label: `Toprak Nemi Eşiği (${crop.name})`,
          detail: `%${soilMoisture} ≥ %${stopThreshold} hedef tamamlandı`,
          passed: false,
        },
        {
          id: 'rain',
          label: '24s Yağış Olasılığı',
          detail: `%${rainProbability} (< %40 eşiği)`,
          passed: rainOk,
        },
        {
          id: 'pv',
          label: 'PV Güç Üretimi',
          detail: `${solarPower} W (> 40 W eşiği)`,
          passed: pvOk,
        },
      ],
    };
  }

  if (rainProbability >= 40) {
    return {
      statusLabel: 'ERTELENDİ (Yağış Bekleniyor)',
      shortCategory: 'Ertelendi',
      tone: 'rain-wait',
      pumpActive: false,
      pumpCurrentAmp: 0,
      safeMode: false,
      startThreshold,
      stopThreshold,
      cropName: crop.name,
      soilName: soil.name,
      reasoning: `Seçili lokasyonda 24 saatlik yağış olasılığı %${rainProbability} (≥ %40 eşiği). Beklenen yağış nedeniyle ${crop.name} sulaması ertelendi ve su rezervi korundu.`,
      checks: [
        {
          id: 'moisture',
          label: `Toprak Nemi Eşiği (${crop.name})`,
          detail: `%${soilMoisture} (< %${stopThreshold} üst sınır)`,
          passed: soilMoisture < startThreshold,
        },
        {
          id: 'rain',
          label: '24s Yağış Olasılığı',
          detail: `%${rainProbability} ≥ %40 erteleme eşiği`,
          passed: false,
        },
        {
          id: 'pv',
          label: 'PV Güç Üretimi',
          detail: `${solarPower} W`,
          passed: pvOk,
        },
      ],
    };
  }

  if (soilMoisture < startThreshold) {
    if (pvOk) {
      const current = calcPumpCurrent(solarPower);
      return {
        statusLabel: 'POMPA AKTİF (Sulama Başladı)',
        shortCategory: 'Pompa Aktif',
        tone: 'active',
        pumpActive: true,
        pumpCurrentAmp: current,
        safeMode: false,
        startThreshold,
        stopThreshold,
        cropName: crop.name,
        soilName: soil.name,
        reasoning: `Tüm koşullar sağlandı: ${crop.name} (${soil.name}) için nem %${soilMoisture} (< %${startThreshold}), yağış olasılığı %${rainProbability} (< %40) ve PV gücü ${solarPower} W (> 40 W). Pompa güneş enerjisiyle çalışıyor.`,
        checks: [
          {
            id: 'moisture',
            label: `Toprak Nemi Eşiği (${crop.name})`,
            detail: `%${soilMoisture} < %${startThreshold} sulama gerekli`,
            passed: true,
          },
          {
            id: 'rain',
            label: '24s Yağış Olasılığı',
            detail: `%${rainProbability} < %40 yağış riski yok`,
            passed: true,
          },
          {
            id: 'pv',
            label: 'PV Güç Üretimi',
            detail: `${solarPower} W > 40 W yeterli güneş`,
            passed: true,
          },
        ],
      };
    }

    return {
      statusLabel: 'ERTELENDİ (Güneş Üretimi Bekleniyor)',
      shortCategory: 'Ertelendi',
      tone: 'solar-wait',
      pumpActive: false,
      pumpCurrentAmp: 0,
      safeMode: false,
      startThreshold,
      stopThreshold,
      cropName: crop.name,
      soilName: soil.name,
      reasoning: `${crop.name} için nem %${soilMoisture} (< %${startThreshold}) seviyesinde sulama gerektiriyor ancak anlık PV gücü ${solarPower} W (≤ 40 W eşiği). Akü tüketimini önlemek için güneş üretimi bekleniyor.`,
      checks: [
        {
          id: 'moisture',
          label: `Toprak Nemi Eşiği (${crop.name})`,
          detail: `%${soilMoisture} < %${startThreshold} sulama gerekli`,
          passed: true,
        },
        {
          id: 'rain',
          label: '24s Yağış Olasılığı',
          detail: `%${rainProbability} < %40 yağış riski yok`,
          passed: true,
        },
        {
          id: 'pv',
          label: 'PV Güç Üretimi',
          detail: `${solarPower} W ≤ 40 W yetersiz PV`,
          passed: false,
        },
      ],
    };
  }

  // Between startThreshold and stopThreshold
  if (wasPumpActive) {
    if (pvOk) {
      const current = calcPumpCurrent(solarPower);
      return {
        statusLabel: 'POMPA AKTİF (Sulama Başladı)',
        shortCategory: 'Pompa Aktif',
        tone: 'active',
        pumpActive: true,
        pumpCurrentAmp: current,
        safeMode: false,
        startThreshold,
        stopThreshold,
        cropName: crop.name,
        soilName: soil.name,
        reasoning: `Histerezis aktif bandı (%${soilMoisture}, %${startThreshold}–%${stopThreshold} arası): ${crop.name} (${soil.name}) döngüsü sürdüğü ve PV gücü (${solarPower} W > 40 W) yeterli olduğu için %${stopThreshold} hedefine kadar sulama devam ediyor.`,
        checks: [
          {
            id: 'moisture',
            label: `Toprak Nemi Histerezisi (${crop.name})`,
            detail: `%${soilMoisture} (%${startThreshold}–%${stopThreshold} aktif sürdürme)`,
            passed: true,
          },
          {
            id: 'rain',
            label: '24s Yağış Olasılığı',
            detail: `%${rainProbability} < %40 uygun`,
            passed: true,
          },
          {
            id: 'pv',
            label: 'PV Güç Üretimi',
            detail: `${solarPower} W > 40 W yeterli PV`,
            passed: true,
          },
        ],
      };
    }

    return {
      statusLabel: 'ERTELENDİ (Güneş Üretimi Bekleniyor)',
      shortCategory: 'Ertelendi',
      tone: 'solar-wait',
      pumpActive: false,
      pumpCurrentAmp: 0,
      safeMode: false,
      startThreshold,
      stopThreshold,
      cropName: crop.name,
      soilName: soil.name,
      reasoning: `Toprak nemi %${soilMoisture} ile ${crop.name} histerezis bandında ancak PV gücü ${solarPower} W (≤ 40 W) sınırının altına düştü. Güneş ışınımı arttığında döngü tamamlanacak.`,
      checks: [
        {
          id: 'moisture',
          label: `Toprak Nemi Histerezisi (${crop.name})`,
          detail: `%${soilMoisture} (%${startThreshold}–%${stopThreshold} bandı)`,
          passed: true,
        },
        {
          id: 'rain',
          label: '24s Yağış Olasılığı',
          detail: `%${rainProbability} < %40 uygun`,
          passed: true,
        },
        {
          id: 'pv',
          label: 'PV Güç Üretimi',
          detail: `${solarPower} W ≤ 40 W yetersiz PV`,
          passed: false,
        },
      ],
    };
  }

  return {
    statusLabel: `DURDURULDU (Hedef Nem Bandında · %${startThreshold}–%${stopThreshold})`,
    shortCategory: 'Durduruldu',
    tone: 'stopped',
    pumpActive: false,
    pumpCurrentAmp: 0,
    safeMode: false,
    startThreshold,
    stopThreshold,
    cropName: crop.name,
    soilName: soil.name,
    reasoning: `Toprak nemi %${soilMoisture} ile ${crop.name} (${soil.name}) için optimal koruma bandında (%${startThreshold}–%${stopThreshold}). Nem %${startThreshold} altına düşmeden gereksiz pompa başlatması engelleniyor.`,
    checks: [
      {
        id: 'moisture',
        label: `Toprak Nemi Histerezisi (${crop.name})`,
        detail: `%${soilMoisture} (%${startThreshold}–%${stopThreshold} koruma bandı)`,
        passed: false,
      },
      {
        id: 'rain',
        label: '24s Yağış Olasılığı',
        detail: `%${rainProbability} < %40`,
        passed: true,
      },
      {
        id: 'pv',
        label: 'PV Güç Üretimi',
        detail: `${solarPower} W`,
        passed: pvOk,
      },
    ],
  };
}

export const MONTE_CARLO_SCENARIOS: ScenarioBenchmark[] = [
  {
    id: 'dry',
    label: 'Az Yağışlı (%10)',
    rainRate: '%10',
    solDamlaWaterL: 1290,
    timerWaterL: 1420,
    waterSavedPct: 9.2,
    solDamlaSolarMatchPct: 99,
    timerSolarMatchPct: 48,
  },
  {
    id: 'moderate',
    label: 'Orta (%26)',
    rainRate: '%26',
    solDamlaWaterL: 947,
    timerWaterL: 1280,
    waterSavedPct: 26.0,
    solDamlaSolarMatchPct: 99,
    timerSolarMatchPct: 43,
  },
  {
    id: 'rainy',
    label: 'Yağışlı (%53)',
    rainRate: '%53',
    solDamlaWaterL: 649,
    timerWaterL: 1180,
    waterSavedPct: 45.0,
    solDamlaSolarMatchPct: 98,
    timerSolarMatchPct: 36,
  },
];

export const INITIAL_TELEMETRY_LOGS: TelemetryLogRow[] = [
  {
    id: 'log-108',
    timestamp: '14:20:00',
    soilMoisture: 42,
    solarPower: 85,
    pumpCurrent: 3.09,
    decisionStatus: 'POMPA AKTİF (Sulama Başladı)',
    tone: 'active',
  },
  {
    id: 'log-107',
    timestamp: '14:05:00',
    soilMoisture: 44,
    solarPower: 78,
    pumpCurrent: 3.01,
    decisionStatus: 'POMPA AKTİF (Sulama Başladı)',
    tone: 'active',
  },
  {
    id: 'log-106',
    timestamp: '13:50:00',
    soilMoisture: 47,
    solarPower: 34,
    pumpCurrent: 0.0,
    decisionStatus: 'ERTELENDİ (Güneş Üretimi Bekleniyor)',
    tone: 'solar-wait',
  },
  {
    id: 'log-105',
    timestamp: '13:35:00',
    soilMoisture: 48,
    solarPower: 62,
    pumpCurrent: 0.0,
    decisionStatus: 'ERTELENDİ (Yağış Bekleniyor)',
    tone: 'rain-wait',
  },
  {
    id: 'log-104',
    timestamp: '13:20:00',
    soilMoisture: 76,
    solarPower: 91,
    pumpCurrent: 0.0,
    decisionStatus: 'DURDURULDU (Hedef Neme Ulaşıldı)',
    tone: 'stopped',
  },
  {
    id: 'log-103',
    timestamp: '13:05:00',
    soilMoisture: 68,
    solarPower: 88,
    pumpCurrent: 3.12,
    decisionStatus: 'POMPA AKTİF (Sulama Başladı)',
    tone: 'active',
  },
  {
    id: 'log-102',
    timestamp: '12:50:00',
    soilMoisture: 45,
    solarPower: 54,
    pumpCurrent: 2.74,
    decisionStatus: 'POMPA AKTİF (Güvenli Mod)',
    tone: 'active',
    safeMode: true,
  },
  {
    id: 'log-101',
    timestamp: '12:35:00',
    soilMoisture: 49,
    solarPower: 28,
    pumpCurrent: 0.0,
    decisionStatus: 'ERTELENDİ (Güneş Üretimi Bekleniyor)',
    tone: 'solar-wait',
  },
];
