import React, { useState } from 'react';
import { DimensionAggregation } from '../../types/commercial';
import {
  formatGuaranies,
  formatTons,
  formatPercent,
  formatSignedPercent
} from '../../services/dataNormalizer';
import {
  CHART_TOOLTIP_STYLE,
  CHART_GRID_STROKE,
  AnalyticsEmptyState
} from './AnalyticsEmptyState';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Cell
} from 'recharts';

interface VarianceChartProps {
  data: DimensionAggregation[];
  title?: string;
  dimensionLabel?: string;
  onSelectDimension?: (name: string) => void;
  onResetFilters?: () => void;
}

export const VarianceChart: React.FC<VarianceChartProps> = ({
  data,
  title = 'Desviación Neta por Zona',
  onSelectDimension,
  onResetFilters
}) => {
  const [metricMode, setMetricMode] = useState<'facturacion' | 'toneladas'>('facturacion');
  const [viewMode, setViewMode] = useState<'absolute' | 'percentage'>('absolute');

  const chartData = data
    .map(d => {
      const isFact = metricMode === 'facturacion';
      const deltaAbs = isFact ? d.deltaFact : d.deltaTon;
      const obj = isFact ? d.objetivoFact : d.objetivoTon;
      const deltaPct = obj > 0 ? (deltaAbs / obj) * 100 : 0;

      return {
        name: d.nombre,
        shortName: d.nombre.length > 16 ? `${d.nombre.slice(0, 15)}…` : d.nombre,
        clave: d.clave,
        delta: viewMode === 'absolute' ? (isFact ? Math.round(deltaAbs / 1_000_000) : deltaAbs) : deltaPct,
        deltaRaw: deltaAbs,
        deltaPct,
        real: isFact ? d.realFact : d.realTon,
        obj: isFact ? d.objetivoFact : d.objetivoTon,
        isPositive: deltaAbs >= 0
      };
    })
    .sort((a, b) => b.delta - a.delta);

  return (
    <div className="flex h-full flex-col rounded-[8px] border border-[#1E293B] bg-[#111622] p-4">
      {/* Header with Compact Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E293B] pb-2.5 mb-3">
        <div>
          <h3 className="text-xs font-semibold tracking-tight text-[#F1F5F9]">
            {title}
          </h3>
          <p className="text-[11px] text-[#64748B]">
            Brecha respecto a la meta (eje cero)
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Metric toggle */}
          <div className="inline-flex items-center rounded-[6px] border border-[#1E293B] bg-[#0B0F17] p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setMetricMode('facturacion')}
              className={`rounded-[4px] px-2 py-0.5 font-medium transition-colors cursor-pointer ${
                metricMode === 'facturacion'
                  ? 'bg-[#3B82F6] text-white'
                  : 'text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              PYG
            </button>
            <button
              type="button"
              onClick={() => setMetricMode('toneladas')}
              className={`rounded-[4px] px-2 py-0.5 font-medium transition-colors cursor-pointer ${
                metricMode === 'toneladas'
                  ? 'bg-[#3B82F6] text-white'
                  : 'text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              Ton
            </button>
          </div>

          {/* Unit toggle */}
          <div className="inline-flex items-center rounded-[6px] border border-[#1E293B] bg-[#0B0F17] p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setViewMode('absolute')}
              className={`rounded-[4px] px-2 py-0.5 font-medium transition-colors cursor-pointer ${
                viewMode === 'absolute'
                  ? 'bg-[#182030] text-[#F1F5F9]'
                  : 'text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              Abs
            </button>
            <button
              type="button"
              onClick={() => setViewMode('percentage')}
              className={`rounded-[4px] px-2 py-0.5 font-medium transition-colors cursor-pointer ${
                viewMode === 'percentage'
                  ? 'bg-[#182030] text-[#F1F5F9]'
                  : 'text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              %
            </button>
          </div>
        </div>
      </div>

      {/* Zero-Centered Horizontal Bar Chart */}
      {chartData.length === 0 ? (
        <AnalyticsEmptyState compact onResetFilters={onResetFilters} />
      ) : (
        <div className="h-60 w-full flex-1">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              layout="vertical"
              margin={{ top: 4, right: 16, left: 4, bottom: 0 }}
            >
              <CartesianGrid stroke={CHART_GRID_STROKE} horizontal={false} />
              <XAxis
                type="number"
                axisLine={{ stroke: '#1E293B' }}
                tickLine={false}
                tick={{ fontSize: 11, fill: '#64748B' }}
                tickFormatter={v =>
                  viewMode === 'absolute'
                    ? metricMode === 'facturacion'
                      ? `₲${Number(v).toLocaleString('es-PY')}M`
                      : `${Number(v).toLocaleString('es-PY')}T`
                    : formatPercent(Number(v), 0)
                }
              />
              <YAxis
                type="category"
                dataKey="shortName"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: '#94A3B8' }}
                width={118}
              />
              <ReferenceLine x={0} stroke="#334155" strokeWidth={1.5} />
              <Tooltip
                cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                formatter={(_val: any, _name: any, item: any) => {
                  const payload = item.payload;
                  const isFact = metricMode === 'facturacion';
                  const formattedDelta = isFact
                    ? formatGuaranies(payload.deltaRaw, true)
                    : formatTons(payload.deltaRaw, 2);
                  const formattedReal = isFact
                    ? formatGuaranies(payload.real)
                    : formatTons(payload.real, 2);
                  const formattedObj = isFact
                    ? formatGuaranies(payload.obj)
                    : formatTons(payload.obj, 2);

                  return [
                    <div key="tip" className="space-y-1 text-xs tabular-nums">
                      <div className="font-semibold text-[#F1F5F9]">{payload.name}</div>
                      <div>
                        <span className="text-[#94A3B8]">Desviación: </span>
                        <strong className={payload.isPositive ? 'text-[#10B981]' : 'text-[#EF4444]'}>
                          {payload.deltaRaw > 0 ? '+' : ''}
                          {formattedDelta} ({formatSignedPercent(payload.deltaPct, 1)})
                        </strong>
                      </div>
                      <div className="text-[11px] text-[#94A3B8]">
                        Real: {formattedReal} · Meta: {formattedObj}
                      </div>
                    </div>,
                    ''
                  ];
                }}
                labelFormatter={() => ''}
                contentStyle={CHART_TOOLTIP_STYLE}
              />
              <Bar
                dataKey="delta"
                barSize={16}
                radius={[3, 3, 3, 3]}
                onClick={(entry: any) => {
                  if (entry?.name) onSelectDimension?.(entry.name);
                }}
                cursor="pointer"
              >
                {chartData.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={entry.isPositive ? '#10B981' : '#EF4444'}
                    fillOpacity={0.88}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};
