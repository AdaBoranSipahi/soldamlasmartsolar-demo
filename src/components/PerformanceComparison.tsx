import React, { useState } from 'react';
import { MONTE_CARLO_SCENARIOS, ScenarioBenchmark } from '../data/solDamlaEngine';

export const PerformanceComparison: React.FC = () => {
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>('moderate');
  const activeScenario: ScenarioBenchmark =
    MONTE_CARLO_SCENARIOS.find((s) => s.id === selectedScenarioId) ??
    MONTE_CARLO_SCENARIOS[1];

  const maxWaterL = 1500;

  return (
    <section id="performance" aria-labelledby="performance-heading" className="scroll-mt-8">
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium tracking-wide text-slate-500 dark:text-slate-400">
            Modül 02 · Monte Carlo &amp; Saha Doğrulama
          </p>
          <h2
            id="performance-heading"
            className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl"
          >
            A/B Performans ve Tasarruf Karşılaştırması
          </h2>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Referans Karşılaştırma: SolDamla vs. Sabit Zamanlayıcı (06:00)
        </p>
      </div>

      {/* 3 Core KPI Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {/* KPI 1 */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Medyan Su Tasarrufu
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-bold tracking-tight tabular-nums text-sky-600 dark:text-sky-400 sm:text-4xl">
              %26
            </span>
            <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              daha az su tüketimi
            </span>
          </div>
          <p className="mt-3 border-t border-slate-100 pt-3 font-mono text-xs tabular-nums text-slate-600 dark:border-slate-800 dark:text-slate-400">
            P10–P90 aralığı: %9–%45
          </p>
        </div>

        {/* KPI 2 */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Güneşle Çakışan Enerji Payı
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-bold tracking-tight tabular-nums text-amber-500 sm:text-4xl">
              %99
            </span>
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              doğrudan PV uyumu
            </span>
          </div>
          <p className="mt-3 border-t border-slate-100 pt-3 font-mono text-xs tabular-nums text-slate-600 dark:border-slate-800 dark:text-slate-400">
            Sabit zamanlayıcı (06:00): %43
          </p>
        </div>

        {/* KPI 3 */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Hedef Nem Aralığında Kalma
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-bold tracking-tight tabular-nums text-emerald-600 dark:text-emerald-400 sm:text-4xl">
              ≥%95
            </span>
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              kök bölgesi kararlılığı
            </span>
          </div>
          <p className="mt-3 border-t border-slate-100 pt-3 font-mono text-xs tabular-nums text-slate-600 dark:border-slate-800 dark:text-slate-400">
            %50–%75 histerezis kontrol bandı
          </p>
        </div>
      </div>

      {/* Interactive Scenario Selector + Side-by-Side Comparison Charts */}
      <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5 sm:p-7 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 dark:border-slate-800 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Yağış Senaryolarına Göre Su Kullanımı ve Güneş Eşleşmesi
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Senaryo seçerek sezonluk litre tüketimi ve güneş üretimi çakışma oranlarını inceleyin.
            </p>
          </div>

          <div
            className="inline-flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800/80"
            role="tablist"
            aria-label="Yağış senaryoları"
          >
            {MONTE_CARLO_SCENARIOS.map((scenario) => {
              const active = scenario.id === selectedScenarioId;
              return (
                <button
                  key={scenario.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedScenarioId(scenario.id)}
                  className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-slate-50'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {scenario.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Highlighted Scenario Delta Summary */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-lg bg-slate-50 px-4 py-3 text-xs dark:bg-slate-800/50">
          <div className="font-medium text-slate-700 dark:text-slate-200">
            Seçili Senaryo: <span className="font-bold">{activeScenario.label}</span>
          </div>
          <div className="flex flex-wrap items-center gap-5 font-mono tabular-nums">
            <span className="text-sky-700 dark:text-sky-400">
              Su Kazancı: -{(activeScenario.timerWaterL - activeScenario.solDamlaWaterL).toLocaleString('tr-TR')} L (%{activeScenario.waterSavedPct.toFixed(1).replace('.', ',')})
            </span>
            <span className="text-amber-700 dark:text-amber-400">
              PV Çakışma Farkı: +%{activeScenario.solDamlaSolarMatchPct - activeScenario.timerSolarMatchPct}
            </span>
          </div>
        </div>

        {/* Two Charts Side-by-Side */}
        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-2">
          {/* Chart 1: Kullanılan Su (L) */}
          <div>
            <div className="mb-4 flex items-center justify-between gap-2">
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Kullanılan Su (L)
              </h4>
              <div className="flex items-center gap-4 text-[11px] text-slate-600 dark:text-slate-400">
                <span className="flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-xs bg-slate-300 dark:bg-slate-600" />
                  Sabit Zamanlayıcı (06:00)
                </span>
                <span className="flex items-center gap-1.5 font-medium text-sky-700 dark:text-sky-400">
                  <span className="inline-block h-2.5 w-2.5 rounded-xs bg-sky-600" />
                  SolDamla
                </span>
              </div>
            </div>

            <div className="space-y-4">
              {MONTE_CARLO_SCENARIOS.map((s) => {
                const isSelected = s.id === selectedScenarioId;
                const timerWidth = Math.round((s.timerWaterL / maxWaterL) * 100);
                const solWidth = Math.round((s.solDamlaWaterL / maxWaterL) * 100);

                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedScenarioId(s.id)}
                    className={`block w-full rounded-lg p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-sky-600 ${
                      isSelected
                        ? 'bg-sky-50/70 ring-1 ring-sky-200 dark:bg-sky-950/25 dark:ring-sky-800/70'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {s.label}
                      </span>
                      <span className="font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                        -%{s.waterSavedPct.toFixed(0)} su
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center gap-3">
                        <div className="h-3.5 flex-1 overflow-hidden rounded-sm bg-slate-100 dark:bg-slate-800">
                          <div
                            className="h-full rounded-sm bg-slate-300 transition-all duration-300 dark:bg-slate-600"
                            style={{ width: `${timerWidth}%` }}
                          />
                        </div>
                        <span className="w-16 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400">
                          {s.timerWaterL} L
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="h-3.5 flex-1 overflow-hidden rounded-sm bg-slate-100 dark:bg-slate-800">
                          <div
                            className="h-full rounded-sm bg-sky-600 transition-all duration-300"
                            style={{ width: `${solWidth}%` }}
                          />
                        </div>
                        <span className="w-16 text-right font-mono text-xs font-semibold tabular-nums text-sky-700 dark:text-sky-400">
                          {s.solDamlaWaterL} L
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Chart 2: Güneş Enerjisi Eşleşmesi (%) */}
          <div>
            <div className="mb-4 flex items-center justify-between gap-2">
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Güneş Enerjisi Eşleşmesi (%)
              </h4>
              <div className="flex items-center gap-4 text-[11px] text-slate-600 dark:text-slate-400">
                <span className="flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-xs bg-slate-300 dark:bg-slate-600" />
                  Sabit Zamanlayıcı (06:00)
                </span>
                <span className="flex items-center gap-1.5 font-medium text-amber-600 dark:text-amber-400">
                  <span className="inline-block h-2.5 w-2.5 rounded-xs bg-amber-500" />
                  SolDamla
                </span>
              </div>
            </div>

            <div className="space-y-4">
              {MONTE_CARLO_SCENARIOS.map((s) => {
                const isSelected = s.id === selectedScenarioId;

                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedScenarioId(s.id)}
                    className={`block w-full rounded-lg p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-amber-500 ${
                      isSelected
                        ? 'bg-amber-50/70 ring-1 ring-amber-200 dark:bg-amber-950/25 dark:ring-amber-800/70'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {s.label}
                      </span>
                      <span className="font-mono font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                        +%{s.solDamlaSolarMatchPct - s.timerSolarMatchPct} PV verimi
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center gap-3">
                        <div className="h-3.5 flex-1 overflow-hidden rounded-sm bg-slate-100 dark:bg-slate-800">
                          <div
                            className="h-full rounded-sm bg-slate-300 transition-all duration-300 dark:bg-slate-600"
                            style={{ width: `${s.timerSolarMatchPct}%` }}
                          />
                        </div>
                        <span className="w-16 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400">
                          %{s.timerSolarMatchPct}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="h-3.5 flex-1 overflow-hidden rounded-sm bg-slate-100 dark:bg-slate-800">
                          <div
                            className="h-full rounded-sm bg-amber-500 transition-all duration-300"
                            style={{ width: `${s.solDamlaSolarMatchPct}%` }}
                          />
                        </div>
                        <span className="w-16 text-right font-mono text-xs font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                          %{s.solDamlaSolarMatchPct}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
