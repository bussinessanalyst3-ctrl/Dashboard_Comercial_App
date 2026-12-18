import React from 'react';
import { DimensionAggregation } from '../../types/commercial';
import { formatGuaranies, formatPercent } from '../../services/dataNormalizer';
import {
  CHART_TOOLTIP_STYLE,
  CHART_TOOLTIP_LABEL_STYLE,
  CHART_GRID_STROKE,
  AnalyticsEmptyState
} from './AnalyticsEmptyState';
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine
} from 'recharts';

interface ParetoChartProps {
  products: DimensionAggregation[];
  title?: string;
  onSelectProduct?: (name: string) => void;
  onResetFilters?: () => void;
}

export const ParetoChart: React.FC<ParetoChartProps> = ({
  products,
  title = 'Concentración Comercial (Pareto 80/20)',
  onSelectProduct,
  onResetFilters
}) => {
  const sorted = [...products].sort((a, b) => b.realFact - a.realFact);
  const totalFact = sorted.reduce((acc, p) => acc + p.realFact, 0);

  let accumulated = 0;
  const data = sorted.map(p => {
    accumulated += p.realFact;
    const cumPct = totalFact > 0 ? (accumulated / totalFact) * 100 : 0;
    return {
      name: p.nombre,
      shortName: p.nombre.length > 13 ? `${p.nombre.slice(0, 12)}…` : p.nombre,
      facturacionM: Math.round(p.realFact / 1_000_000),
      facturacionRaw: p.realFact,
      cumPct: Math.round(cumPct * 10) / 10,
      share: totalFact > 0 ? formatPercent((p.realFact / totalFact) * 100, 1) : '0,0%'
    };
  });

  return (
    <div className="flex h-full flex-col rounded-[8px] border border-[#1E293B] bg-[#111622] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E293B] pb-2.5 mb-3">
        <div>
          <h3 className="text-xs font-semibold tracking-tight text-[#F1F5F9]">
            {title}
          </h3>
          <p className="text-[11px] text-[#64748B]">
            Facturación por línea y acumulación porcentual
          </p>
        </div>

        <div className="flex items-center gap-3 text-[11px] text-[#94A3B8]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-[#3B82F6]" /> Facturación
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-3.5 rounded-full bg-[#F59E0B]" /> Acumulado %
          </span>
        </div>
      </div>

      {data.length === 0 ? (
        <AnalyticsEmptyState compact onResetFilters={onResetFilters} />
      ) : (
        <div className="h-64 w-full flex-1">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={data}
              margin={{ top: 8, right: 12, left: -8, bottom: 20 }}
            >
              <CartesianGrid stroke={CHART_GRID_STROKE} vertical={false} />
              <XAxis
                dataKey="shortName"
                angle={-20}
                textAnchor="end"
                interval={0}
                height={42}
                axisLine={{ stroke: '#1E293B' }}
                tickLine={false}
                tick={{ fontSize: 10, fill: '#94A3B8' }}
              />
              <YAxis
                yAxisId="left"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: '#64748B' }}
                tickFormatter={v => `₲${Number(v).toLocaleString('es-PY')}M`}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                domain={[0, 100]}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: '#F59E0B' }}
                tickFormatter={v => `${v}%`}
              />
              <ReferenceLine
                yAxisId="right"
                y={80}
                stroke="#F59E0B"
                strokeOpacity={0.65}
                strokeDasharray="4 4"
                label={{
                  value: '80%',
                  fill: '#F59E0B',
                  fontSize: 10,
                  position: 'insideTopRight'
                }}
              />
              <Tooltip
                cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                formatter={(_val: any, name: any, item: any) => {
                  const p = item.payload;
                  if (name === 'facturacionM') {
                    return [
                      `${formatGuaranies(p.facturacionRaw)} (${p.share})`,
                      'Facturación Real'
                    ];
                  }
                  return [formatPercent(p.cumPct, 1), 'Acumulado Pareto'];
                }}
                labelFormatter={(_label: any, payload: any) =>
                  payload?.[0]?.payload?.name || ''
                }
                contentStyle={CHART_TOOLTIP_STYLE}
                labelStyle={CHART_TOOLTIP_LABEL_STYLE}
              />
              <Bar
                yAxisId="left"
                dataKey="facturacionM"
                fill="#3B82F6"
                fillOpacity={0.85}
                maxBarSize={32}
                radius={[3, 3, 0, 0]}
                onClick={(e: any) => {
                  if (e?.name) onSelectProduct?.(e.name);
                }}
                cursor="pointer"
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="cumPct"
                stroke="#F59E0B"
                strokeWidth={2}
                dot={{ r: 2.5, fill: '#F59E0B', strokeWidth: 0 }}
                activeDot={{ r: 4, fill: '#F59E0B' }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};
