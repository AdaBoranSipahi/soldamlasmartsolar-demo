import React, { useMemo, useState } from 'react';
import { Download, Pause, Play } from 'lucide-react';
import { DecisionTone, TelemetryLogRow } from '../data/solDamlaEngine';

interface TelemetryLogsProps {
  logs: TelemetryLogRow[];
  liveStreamEnabled: boolean;
  onToggleLiveStream: () => void;
}

type FilterOption = 'all' | 'active' | 'delayed' | 'stopped';

function getDecisionGlyph(tone: DecisionTone) {
  switch (tone) {
    case 'active':
      return {
        symbol: '●',
        className: 'text-emerald-700 dark:text-emerald-400',
      };
    case 'solar-wait':
      return {
        symbol: '▲',
        className: 'text-amber-700 dark:text-amber-400',
      };
    case 'rain-wait':
      return {
        symbol: '▲',
        className: 'text-sky-700 dark:text-sky-400',
      };
    case 'stopped':
    default:
      return {
        symbol: '■',
        className: 'text-slate-600 dark:text-slate-400',
      };
  }
}

export const TelemetryLogs: React.FC<TelemetryLogsProps> = ({
  logs,
  liveStreamEnabled,
  onToggleLiveStream,
}) => {
  const [filter, setFilter] = useState<FilterOption>('all');

  const filteredLogs = useMemo(() => {
    if (filter === 'all') return logs;
    if (filter === 'active') return logs.filter((r) => r.tone === 'active');
    if (filter === 'delayed') {
      return logs.filter((r) => r.tone === 'solar-wait' || r.tone === 'rain-wait');
    }
    return logs.filter((r) => r.tone === 'stopped');
  }, [logs, filter]);

  const handleExportCsv = () => {
    const header = ['Zaman', 'Toprak Nemi (%)', 'PV Gücü (W)', 'Pompa Akımı (A)', 'Karar Durumu'];
    const rows = filteredLogs.map((row) => [
      row.timestamp,
      String(row.soilMoisture),
      String(row.solarPower),
      row.pumpCurrent.toFixed(2),
      `"${row.decisionStatus}"`,
    ]);
    const csvContent = '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'soldamla-esp32-telemetri.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section id="telemetry" aria-labelledby="telemetry-heading" className="scroll-mt-8">
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-medium tracking-wide text-slate-500 dark:text-slate-400">
            Modül 03 · Donanım Veri Akışı
          </p>
          <h2
            id="telemetry-heading"
            className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl"
          >
            Donanım &amp; Telemetri Kayıtları (ESP32 + INA219)
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleLiveStream}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
              liveStreamEnabled
                ? 'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-500'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            {liveStreamEnabled ? (
              <>
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Canlı Örnekleme Açık</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Canlı Örneklemeyi Başlat</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>CSV İndir</span>
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        {/* Filter Bar */}
        <div className="flex flex-col gap-3 border-b border-slate-200 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6 dark:border-slate-800">
          <div
            className="inline-flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800/80"
            role="group"
            aria-label="Telemetri durum filtresi"
          >
            {[
              { id: 'all' as const, label: 'Tümü' },
              { id: 'active' as const, label: 'Pompa Aktif' },
              { id: 'delayed' as const, label: 'Ertelendi' },
              { id: 'stopped' as const, label: 'Durduruldu' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`min-h-[34px] rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-600 ${
                  filter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-slate-50'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            {liveStreamEnabled && (
              <span className="inline-flex items-center gap-1.5 font-mono text-emerald-700 dark:text-emerald-400">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true" />
                INA219 I2C Okuma
              </span>
            )}
            <span className="font-mono tabular-nums">
              {filteredLogs.length} kayıt listeleniyor
            </span>
          </div>
        </div>

        {/* Responsive Telemetry Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                <th scope="col" className="px-4 py-3 sm:px-6">
                  Zaman
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  Toprak Nemi (%)
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  PV Gücü (W)
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  Pompa Akımı (A)
                </th>
                <th scope="col" className="px-4 py-3 sm:px-6">
                  Karar Durumu
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-10 text-center text-sm text-slate-500 dark:text-slate-400"
                  >
                    Seçili filtreye uygun donanım kaydı bulunamadı.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((row) => {
                  const glyph = getDecisionGlyph(row.tone);
                  return (
                    <tr
                      key={row.id}
                      className="transition-colors hover:bg-slate-50/90 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-4 py-3.5 font-mono text-xs font-medium tabular-nums text-slate-700 sm:px-6 dark:text-slate-300">
                        {row.timestamp}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold tabular-nums text-sky-700 dark:text-sky-400">
                        %{row.soilMoisture}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                        {row.solarPower} W
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {row.pumpCurrent.toFixed(2)} A
                      </td>
                      <td className="px-4 py-3.5 text-xs font-semibold sm:px-6">
                        <span className={`inline-flex items-center gap-2 ${glyph.className}`}>
                          <span aria-hidden="true">{glyph.symbol}</span>
                          <span>{row.decisionStatus}</span>
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
