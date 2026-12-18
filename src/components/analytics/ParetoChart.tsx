import React from 'react';
import { DimensionAggregation } from '../../types/commercial';
import { formatGuaranies, formatPercent } from '../../services/dataNormalizer';
import {
  CHART_TOOLTIP_STYLE,
  CHART_TOOLTIP_LABEL_STYLE,
  CHART_GRID_STROKE,
  CHART_CURSOR_FILL,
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
    <div className="flex h-full flex-col rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-2.5 mb-3">
        <div>
          <h3 className="text-xs font-semibold tracking-tight text-[#0F172A]">
            {title}
          </h3>
          <p className="text-[11px] text-[#64748B]">
            Facturación por línea y acumulación porcentual
          </p>
        </div>

        <div className="flex items-center gap-3 text-[11px] font-medium text-[#475569]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-[#1D4ED8]" /> Facturación
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-3.5 rounded-full bg-[#D97706]" /> Acumulado %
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
                axisLine={{ stroke: '#E2E8F0' }}
                tickLine={false}
                tick={{ fontSize: 10, fill: '#64748B' }}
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
                tick={{ fontSize: 11, fill: '#B45309' }}
                tickFormatter={v => `${v}%`}
              />
              <ReferenceLine
                yAxisId="right"
                y={80}
                stroke="#94A3B8"
                strokeDasharray="4 4"
                label={{
                  value: '80%',
                  fill: '#64748B',
                  fontSize: 10,
                  fontWeight: 600,
                  position: 'insideTopRight'
                }}
              />
              <Tooltip
                cursor={{ fill: CHART_CURSOR_FILL }}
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
                fill="#1D4ED8"
                fillOpacity={0.9}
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
                stroke="#D97706"
                strokeWidth={2}
                dot={{ r: 2.5, fill: '#D97706', strokeWidth: 0 }}
                activeDot={{ r: 4, fill: '#D97706' }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};
