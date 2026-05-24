import React, { useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import { Trash2, TrendingUp, Sparkles, RefreshCcw, Layout, FileText, BarChart3, HelpCircle, Activity } from 'lucide-react';
import { ChartWidget, ChartType, ColumnMetadata } from '../types';

interface WidgetGridProps {
  widgets: ChartWidget[];
  rawData: Record<string, any>[];
  columns?: ColumnMetadata[];
  onDeleteWidget: (id: string) => void;
  onUpdateWidget: (updated: ChartWidget) => void;
  onTriggerAIExplain: (widget: ChartWidget, aggregatedData: any[]) => void;
}

// Group and aggregate data to prevent duplicate keys on X-axis and keep graphs pristine
export function aggregateDataForChart(
  data: Record<string, any>[],
  xKey: string,
  yKey: string,
  seriesKey?: string,
  aggregateMethod: 'sum' | 'avg' | 'count' | 'none' = 'sum'
): any[] {
  if (data.length === 0) return [];
  if (aggregateMethod === 'none') {
    return data.map(r => ({
      ...r,
      [xKey]: r[xKey],
      [yKey]: Number(r[yKey]) || 0
    })).slice(0, 50); // cap to keep visuals crisp
  }

  const groups: Record<
    string,
    {
      sum: number;
      count: number;
      subKeys: Record<string, { sum: number; count: number }>;
    }
  > = {};

  data.forEach((row) => {
    const xVal = String(row[xKey] !== undefined ? row[xKey] : 'Other');
    const yVal = Number(row[yKey]) || 0;
    const sVal = seriesKey && row[seriesKey] !== undefined ? String(row[seriesKey]) : null;

    if (!groups[xVal]) {
      groups[xVal] = { sum: 0, count: 0, subKeys: {} };
    }
    groups[xVal].sum += yVal;
    groups[xVal].count += 1;

    if (sVal) {
      if (!groups[xVal].subKeys[sVal]) {
        groups[xVal].subKeys[sVal] = { sum: 0, count: 0 };
      }
      groups[xVal].subKeys[sVal].sum += yVal;
      groups[xVal].subKeys[sVal].count += 1;
    }
  });

  return Object.keys(groups).map((key) => {
    const summary: Record<string, any> = { name: key, [xKey]: key };
    const { sum, count, subKeys } = groups[key];

    if (aggregateMethod === 'sum') {
      summary[yKey] = parseFloat(sum.toFixed(2));
    } else if (aggregateMethod === 'avg') {
      summary[yKey] = parseFloat((sum / count).toFixed(2));
    } else if (aggregateMethod === 'count') {
      summary[yKey] = count;
    }

    // Assign series parameters correctly handling sums, counts, and averages
    Object.keys(subKeys).forEach((sk) => {
      const skData = subKeys[sk];
      if (aggregateMethod === 'sum') {
        summary[sk] = parseFloat(skData.sum.toFixed(2));
      } else if (aggregateMethod === 'avg') {
        summary[sk] = parseFloat((skData.sum / skData.count).toFixed(2));
      } else if (aggregateMethod === 'count') {
        summary[sk] = skData.count;
      }
    });

    return summary;
  }).sort((a, b) => {
    // Sort logically if dates
    if (!isNaN(Date.parse(a[xKey])) && !isNaN(Date.parse(b[xKey]))) {
      return Date.parse(a[xKey]) - Date.parse(b[xKey]);
    }
    return String(a[xKey]).localeCompare(String(b[xKey]));
  });
}

const PALETTE = {
  primary: ['#4f46e5', '#6366f1', '#a5b4fc', '#312e81'],
  secondary: ['#475569', '#64748b', '#cbd5e1', '#1e293b'],
  tertiary: ['#0f172a', '#38bdf8', '#bae6fd', '#0284c7'],
  emerald: ['#10b981', '#34d399', '#a7f3d0', '#064e3b'],
  error: ['#ef4444', '#f87171', '#fee2e2', '#7f1d1d'],
  warm: ['#f59e0b', '#fbbf24', '#fef3c7', '#78350f']
};

export default function WidgetGrid({
  widgets,
  rawData,
  columns,
  onDeleteWidget,
  onUpdateWidget,
  onTriggerAIExplain
}: WidgetGridProps) {

  const handleTypeChange = (widget: ChartWidget, newType: ChartType) => {
    onUpdateWidget({ ...widget, type: newType });
  };

  const handleColorSchemeChange = (widget: ChartWidget, newScheme: any) => {
    onUpdateWidget({ ...widget, colorScheme: newScheme });
  };

  if (widgets.length === 0) {
    return (
      <div className="border border-dashed border-slate-300 rounded-2xl p-12 text-center bg-white flex flex-col items-center justify-center min-h-[400px] shadow-sm">
        <Activity className="w-12 h-12 text-indigo-500 mb-3 animate-pulse" />
        <h3 className="font-sans text-xs font-bold text-slate-900">No Active Visual Widgets</h3>
        <p className="text-xs text-slate-500 mt-1 max-w-sm">
          Dynamic reports are empty. Select metrics in the left panels or use our AI Copilot input below to formulate automatic graphs!
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-12 gap-6">
      {widgets.map((widget) => {
        // Find series subkeys
        let subKeys: string[] = [];
        if (widget.seriesKey) {
          const uniqueSubKeys = new Set(rawData.map(r => String(r[widget.seriesKey!] || '')));
          subKeys = Array.from(uniqueSubKeys).filter(k => k !== '');
        }

        const aggregated = aggregateDataForChart(
          rawData,
          widget.xKey,
          widget.yKey,
          widget.seriesKey,
          widget.aggregate
        );

        // Determine columns to display
        const colors = PALETTE[widget.colorScheme] || PALETTE.primary;
        const mainColor = colors[0];

        // Grid span classes
        let spanClass = 'col-span-12';
        if (widget.gridSpan === 'half') spanClass = 'col-span-12 lg:col-span-6';
        if (widget.gridSpan === 'third') spanClass = 'col-span-12 lg:col-span-4';
        if (widget.gridSpan === 'two-thirds') spanClass = 'col-span-12 lg:col-span-8';

        return (
          <div
            key={widget.id}
            className={`${spanClass} bg-white border border-slate-200 rounded-xl flex flex-col transition-all shadow-sm hover:shadow-md relative group overflow-hidden`}
          >
            {/* Grab handle illustration */}
            <div className="absolute top-1 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
              <span className="material-symbols-outlined text-slate-400/50 cursor-grab">drag_indicator</span>
            </div>

            {/* Header */}
            <div className="px-5 py-4 border-b border-slate-200/60 flex justify-between items-start bg-slate-50/55">
              <div>
                <h3 className="font-sans text-xs font-bold text-slate-800 tracking-tight">{widget.title}</h3>
                <p className="text-[10px] text-slate-400">{widget.subtitle || `Metric: ${widget.yKey} aggregated via ${widget.aggregate}`}</p>
              </div>

              {/* Controls */}
              <div className="flex items-center gap-1.5 opacity-80 group-hover:opacity-100 transition-opacity">
                
                {/* Real-time Widget Style Toggler */}
                <select
                  value={widget.type}
                  onChange={(e) => handleTypeChange(widget, e.target.value as ChartType)}
                  className="bg-white border border-slate-200 rounded-md px-1.5 py-0.5 text-[10px] font-bold text-slate-600 focus:outline-none cursor-pointer hover:border-indigo-500"
                  title="Switch chart rendering layout"
                >
                  <option value="bar">Bar Plot</option>
                  <option value="line">Line Plot</option>
                  <option value="area">Area Plot</option>
                  <option value="pie">Pie Plot</option>
                </select>

                {/* Real-time Palette Toggler */}
                <select
                  value={widget.colorScheme}
                  onChange={(e) => handleColorSchemeChange(widget, e.target.value as any)}
                  className="bg-white border border-slate-200 rounded-md px-1.5 py-0.5 text-[10px] font-bold text-slate-600 focus:outline-none cursor-pointer hover:border-indigo-500"
                  title="Change color scheme"
                >
                  <option value="primary">Indigo Polish</option>
                  <option value="emerald">Growth Emerald</option>
                  <option value="secondary">Slate Corporate</option>
                  <option value="warm">Alert Warm</option>
                  <option value="error">Critical Red</option>
                </select>

                {/* Real-time Split Dimension Toggler */}
                {columns && columns.length > 0 && (
                  <select
                    value={widget.seriesKey || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      onUpdateWidget({ ...widget, seriesKey: val || undefined });
                    }}
                    className="bg-white border border-slate-200 rounded-md px-1.5 py-0.5 text-[10px] font-bold text-slate-600 focus:outline-none cursor-pointer hover:border-indigo-500 max-w-[120px] truncate"
                    title="Split chart by dynamic second dimension"
                  >
                    <option value="">No Split (1D)</option>
                    {columns
                      .filter((c) => c.isDimension && c.name !== widget.xKey)
                      .map((c) => (
                        <option key={c.name} value={c.name}>
                          Split by {c.name}
                        </option>
                      ))}
                  </select>
                )}

                <button
                  onClick={() => onTriggerAIExplain(widget, aggregated)}
                  className="p-1 hover:bg-indigo-50 text-indigo-600 rounded-md transition-colors cursor-pointer"
                  title="Call Gemini deep analysis"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                </button>

                <button
                  onClick={() => onDeleteWidget(widget.id)}
                  className="p-1 hover:bg-rose-50 text-rose-600 rounded-md transition-colors cursor-pointer"
                  title="Trash widget"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Graphic Canvas */}
            <div className="p-4 flex-1 flex flex-col justify-between min-h-[260px]">
              {aggregated.length === 0 ? (
                <div className="flex items-center justify-center flex-1 text-[11px] text-slate-400 italic">
                  Incomplete dimensions selected for chart render
                </div>
              ) : (
                <div className="w-full h-60 text-xs text-slate-500">
                  <ResponsiveContainer width="100%" height="100%">
                    {widget.type === 'bar' ? (
                      <BarChart data={aggregated} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey={widget.xKey} tickLine={false} stroke="#94a3b8" />
                        <YAxis tickLine={false} stroke="#94a3b8" />
                        <Tooltip contentStyle={{ fontSize: '11px', borderRadius: '8px' }} />
                        {subKeys.length > 0 ? (
                          subKeys.map((key, i) => (
                            <Bar key={key} dataKey={key} fill={colors[i % colors.length]} radius={[4, 4, 0, 0]} stackId="a" />
                          ))
                        ) : (
                          <Bar dataKey={widget.yKey} fill={mainColor} radius={[4, 4, 0, 0]} />
                        )}
                        <Legend wrapperStyle={{ fontSize: '10px' }} />
                      </BarChart>
                    ) : widget.type === 'line' ? (
                      <LineChart data={aggregated} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey={widget.xKey} tickLine={false} stroke="#94a3b8" />
                        <YAxis tickLine={false} stroke="#94a3b8" />
                        <Tooltip contentStyle={{ fontSize: '11px', borderRadius: '8px' }} />
                        {subKeys.length > 0 ? (
                          subKeys.map((key, i) => (
                            <Line key={key} type="monotone" dataKey={key} stroke={colors[i % colors.length]} strokeWidth={2.5} dot={{ r: 3 }} />
                          ))
                        ) : (
                          <Line type="monotone" dataKey={widget.yKey} stroke={mainColor} strokeWidth={3} dot={{ r: 4 }} />
                        )}
                        <Legend wrapperStyle={{ fontSize: '10px' }} />
                      </LineChart>
                    ) : widget.type === 'area' ? (
                      <AreaChart data={aggregated} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <defs>
                          <linearGradient id={`color-${widget.id}`} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={mainColor} stopOpacity={0.4} />
                            <stop offset="95%" stopColor={mainColor} stopOpacity={0.01} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey={widget.xKey} stroke="#94a3b8" />
                        <YAxis stroke="#94a3b8" />
                        <Tooltip contentStyle={{ fontSize: '11px', borderRadius: '8px' }} />
                        {subKeys.length > 0 ? (
                          subKeys.map((key, i) => (
                            <Area key={key} type="monotone" dataKey={key} stroke={colors[i % colors.length]} fillOpacity={0.2} fill={colors[i % colors.length]} />
                          ))
                        ) : (
                          <Area type="monotone" dataKey={widget.yKey} stroke={mainColor} fillOpacity={1} fill={`url(#color-${widget.id})`} strokeWidth={2.5} />
                        )}
                        <Legend wrapperStyle={{ fontSize: '10px' }} />
                      </AreaChart>
                    ) : (
                      <PieChart>
                        <Pie
                          data={aggregated.slice(0, 8)} // keep Pie readability high
                          dataKey={widget.yKey}
                          nameKey={widget.xKey}
                          cx="50%"
                          cy="50%"
                          innerRadius={45}
                          outerRadius={75}
                          paddingAngle={3}
                          label={({ name, percent }) => `${name.slice(0, 12)} (${(percent * 100).toFixed(0)}%)`}
                          labelLine={false}
                        >
                          {aggregated.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ fontSize: '11px', borderRadius: '8px' }} />
                      </PieChart>
                    )}
                  </ResponsiveContainer>
                </div>
              )}

              {/* Aggregation Metadata Line */}
              <div className="mt-3 pt-2.5 border-t border-slate-100 flex justify-between items-center text-[10px] text-slate-450 font-mono">
                <span>Total records sorted: {rawData.length}</span>
                <span className="bg-indigo-50 px-1.5 py-0.5 rounded font-bold uppercase text-indigo-650 tracking-wider">
                  Mode: {widget.aggregate}
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
