import React, { useState, useMemo } from 'react';
import { DataSource } from '../types';
import {
  Search,
  X,
  Plus,
  Sliders,
  Filter,
  Layers,
  ChevronDown,
  BarChart3,
  LineChart,
  Grid,
  Hash,
  Sparkles,
  Calendar,
  Monitor,
  CalendarClock,
  Briefcase,
  FolderDot,
  Lightbulb,
  FileSpreadsheet
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart as RechartsLineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';

interface PivotExplorerProps {
  activeSource: DataSource;
}

type ViewMode = 'totals' | 'table' | 'line' | 'bar';

export default function PivotExplorer({ activeSource }: PivotExplorerProps) {
  // Select state
  const [selectedDimensions, setSelectedDimensions] = useState<string[]>(
    activeSource.columns.filter((c) => c.isDimension).slice(0, 1).map((c) => c.name)
  );
  const [selectedMetrics, setSelectedMetrics] = useState<string[]>(
    activeSource.columns.filter((c) => c.isMetric).slice(0, 1).map((c) => c.name)
  );
  const [splitDimension, setSplitDimension] = useState<string>('');

  // Searches
  const [dimensionSearch, setDimensionSearch] = useState('');
  const [metricSearch, setMetricSearch] = useState('');

  // Active view filters
  const [activeFilters, setActiveFilters] = useState<{ key: string; value: string }[]>([]);
  const [addingFilterKey, setAddingFilterKey] = useState<string>('');
  const [addingFilterValue, setAddingFilterValue] = useState<string>('');

  // View state
  const [viewMode, setViewMode] = useState<ViewMode>('table');

  // Dimension search filtered
  const filteredDimensionCols = useMemo(() => {
    return activeSource.columns.filter(
      (c) =>
        c.isDimension &&
        c.name.toLowerCase().includes(dimensionSearch.toLowerCase())
    );
  }, [activeSource.columns, dimensionSearch]);

  // Metric search filtered
  const filteredMetricCols = useMemo(() => {
    return activeSource.columns.filter(
      (c) =>
        c.isMetric &&
        c.name.toLowerCase().includes(metricSearch.toLowerCase())
    );
  }, [activeSource.columns, metricSearch]);

  // Unique values for current selected/filterable dimensions to fill the dropdown values
  const dimensionUniqueValues = useMemo(() => {
    const map: Record<string, string[]> = {};
    activeSource.columns
      .filter((c) => c.isDimension)
      .forEach((col) => {
        const set = new Set<string>();
        activeSource.data.forEach((row) => {
          if (row[col.name] !== undefined) {
            set.add(String(row[col.name]));
          }
        });
        map[col.name] = Array.from(set).slice(0, 15); // limit selection listing to first 15 for visual sanity
      });
    return map;
  }, [activeSource.columns, activeSource.data]);

  // Handle toggling dimensions
  const handleToggleDimension = (name: string) => {
    if (selectedDimensions.includes(name)) {
      // Must keep at least one unless there are other selections
      if (selectedDimensions.length > 1) {
        setSelectedDimensions(selectedDimensions.filter((d) => d !== name));
      }
    } else {
      setSelectedDimensions([...selectedDimensions, name]);
      // Remove from split if selected as dimension
      if (splitDimension === name) {
        setSplitDimension('');
      }
    }
  };

  // Handle toggling metrics
  const handleToggleMetric = (name: string) => {
    if (selectedMetrics.includes(name)) {
      if (selectedMetrics.length > 1) {
        setSelectedMetrics(selectedMetrics.filter((m) => m !== name));
      }
    } else {
      setSelectedMetrics([...selectedMetrics, name]);
    }
  };

  // Add custom layout filter
  const handleAddFilter = () => {
    if (!addingFilterKey || !addingFilterValue) return;
    // Prevent duplicate filters on the same key
    if (activeFilters.some((f) => f.key === addingFilterKey)) {
      setActiveFilters(
        activeFilters.map((f) =>
          f.key === addingFilterKey ? { key: addingFilterKey, value: addingFilterValue } : f
        )
      );
    } else {
      setActiveFilters([...activeFilters, { key: addingFilterKey, value: addingFilterValue }]);
    }
    setAddingFilterKey('');
    setAddingFilterValue('');
  };

  const clearFilter = (key: string) => {
    setActiveFilters(activeFilters.filter((f) => f.key !== key));
  };

  // Filter raw data based on filters selection
  const filteredData = useMemo(() => {
    return activeSource.data.filter((row) => {
      return activeFilters.every((f) => {
        const cellVal = String(row[f.key] !== undefined ? row[f.key] : '');
        return cellVal === f.value;
      });
    });
  }, [activeSource.data, activeFilters]);

  // Helper icons for columns representation
  const getColIcon = (name: string) => {
    const lName = name.toLowerCase();
    if (lName.includes('date') || lName.includes('time')) {
      return <Calendar className="w-4 h-4 text-emerald-600" />;
    }
    if (lName.includes('device') || lName.includes('browser')) {
      return <Monitor className="w-4 h-4 text-violet-600" />;
    }
    if (lName.includes('region') || lName.includes('location') || lName.includes('ctry') || lName.includes('segment')) {
      return <Briefcase className="w-4 h-4 text-blue-600" />;
    }
    if (lName.includes('product') || lName.includes('group') || lName.includes('category')) {
      return <FolderDot className="w-4 h-4 text-amber-600" />;
    }
    return <Sliders className="w-4 h-4 text-slate-500" />;
  };

  // Split Dimension Values found in the current datasets
  const activeSplitValues = useMemo(() => {
    if (!splitDimension) return [];
    const set = new Set<string>();
    filteredData.forEach((row) => {
      if (row[splitDimension] !== undefined) {
        set.add(String(row[splitDimension]));
      }
    });
    return Array.from(set).sort();
  }, [filteredData, splitDimension]);

  // Multi-Dimension Pivoting Aggregation Results
  const pivotResults = useMemo(() => {
    // We group records by selectedDimensions values
    // Row representation key: JSON string representation of active dimensions values
    const groups: Record<string, {
      dimensionValues: Record<string, string>;
      metricsSum: Record<string, number>;
      metricsCount: Record<string, number>;
      // For split aggregations: [splitValue][metricName] -> {sum, count}
      splitAggregates: Record<string, Record<string, { sum: number; count: number }>>;
    }> = {};

    filteredData.forEach((row) => {
      // 1. Build compound dimension coordinates key
      const keyObj: Record<string, string> = {};
      selectedDimensions.forEach((dim) => {
        keyObj[dim] = String(row[dim] !== undefined ? row[dim] : 'Other');
      });
      const groupKey = JSON.stringify(keyObj);

      if (!groups[groupKey]) {
        groups[groupKey] = {
          dimensionValues: keyObj,
          metricsSum: {},
          metricsCount: {},
          splitAggregates: {}
        };
        selectedMetrics.forEach((m) => {
          groups[groupKey].metricsSum[m] = 0;
          groups[groupKey].metricsCount[m] = 0;
        });
      }

      // Add basic metric values for row aggregation
      selectedMetrics.forEach((m) => {
        const val = typeof row[m] === 'number' ? row[m] : 0;
        groups[groupKey].metricsSum[m] += val;
        groups[groupKey].metricsCount[m] += 1;
      });

      // 2. Add split dimension aggregation if a split dimension is selected
      if (splitDimension) {
        const sVal = String(row[splitDimension] !== undefined ? row[splitDimension] : 'Other');
        if (!groups[groupKey].splitAggregates[sVal]) {
          groups[groupKey].splitAggregates[sVal] = {};
          selectedMetrics.forEach((m) => {
            groups[groupKey].splitAggregates[sVal][m] = { sum: 0, count: 0 };
          });
        }

        selectedMetrics.forEach((m) => {
          const val = typeof row[m] === 'number' ? row[m] : 0;
          groups[groupKey].splitAggregates[sVal][m].sum += val;
          groups[groupKey].splitAggregates[sVal][m].count += 1;
        });
      }
    });

    // Translate groups into beautiful flat arrays of pivot items
    return Object.values(groups).map((g) => {
      const summary: Record<string, any> = { ...g.dimensionValues };
      
      // Calculate totals/averages per selected metrics
      selectedMetrics.forEach((m) => {
        const totalSum = g.metricsSum[m];
        const count = g.metricsCount[m] || 1;
        // determine aggregation mode default: average for ratios/rates, sum for values
        const isRatio = m.toLowerCase().includes('rate') || m.toLowerCase().includes('probability') || m.toLowerCase().includes('duration');
        summary[m] = isRatio 
          ? parseFloat((totalSum / count).toFixed(2))
          : parseFloat(totalSum.toFixed(2));
      });

      // Add split metrics
      if (splitDimension) {
        activeSplitValues.forEach((sv) => {
          selectedMetrics.forEach((m) => {
            const splitMetricKey = `${m} (${sv})`;
            const item = g.splitAggregates[sv]?.[m];
            if (item) {
              const isRatio = m.toLowerCase().includes('rate') || m.toLowerCase().includes('probability') || m.toLowerCase().includes('duration');
              summary[splitMetricKey] = isRatio
                ? parseFloat((item.sum / (item.count || 1)).toFixed(2))
                : parseFloat(item.sum.toFixed(2));
            } else {
              summary[splitMetricKey] = 0;
            }
          });
        });
      }

      return summary;
    });
  }, [filteredData, selectedDimensions, selectedMetrics, splitDimension, activeSplitValues]);

  // Overall Totals across all filtered rows
  const overallTotals = useMemo(() => {
    const totals: Record<string, number> = {};
    const counts: Record<string, number> = {};
    selectedMetrics.forEach((m) => {
      totals[m] = 0;
      counts[m] = 0;
    });

    filteredData.forEach((row) => {
      selectedMetrics.forEach((m) => {
        const val = typeof row[m] === 'number' ? row[m] : 0;
        totals[m] += val;
        counts[m] += 1;
      });
    });

    const result: Record<string, number> = {};
    selectedMetrics.forEach((m) => {
      const isRatio = m.toLowerCase().includes('rate') || m.toLowerCase().includes('probability') || m.toLowerCase().includes('duration');
      result[m] = isRatio
        ? parseFloat((totals[m] / (counts[m] || 1)).toFixed(2))
        : parseFloat(totals[m].toFixed(2));
    });
    return result;
  }, [filteredData, selectedMetrics]);

  // Dynamic axis label
  const chartXKey = selectedDimensions[0] || 'Dimension';

  // Available split dimensions (exclude active selected dimensions)
  const availableSplitDimensions = useMemo(() => {
    return activeSource.columns.filter((c) => c.isDimension && !selectedDimensions.includes(c.name));
  }, [activeSource.columns, selectedDimensions]);

  return (
    <div className="grid grid-cols-12 gap-6 min-h-[calc(100vh-230px)] bg-[#f8fafc] rounded-2xl border border-slate-100 p-1 md:p-4 font-sans" id="pivot-explorer-root">
      
      {/* 1. Left Dimensions & Metrics Selectors Sidebar */}
      <div className="col-span-12 lg:col-span-3 bg-white border border-slate-200/80 rounded-xl p-4 flex flex-col gap-6" id="pivot-sidebar-panel">
        
        {/* Dynamic Source Branding Label */}
        <div className="border-b border-slate-100 pb-3" id="pivot-sidebar-branding">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center">
              <span className="material-symbols-outlined text-lg font-bold">page_info</span>
            </div>
            <div>
              <h4 className="font-bold text-xs text-slate-800">Lite {activeSource.name}</h4>
              <p className="text-[10px] text-slate-400">Dynamic Multi-dim Pivot Matrix</p>
            </div>
          </div>
        </div>

        {/* DIMENSIONS SELECTOR */}
        <div className="flex flex-col flex-1 min-h-[220px]" id="dimensions-selector-container">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold tracking-wider uppercase text-slate-400 font-mono">Dimensions</span>
            <span className="text-[9px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-bold">{selectedDimensions.length} Selected</span>
          </div>

          {/* Search box */}
          <div className="relative mb-3">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={dimensionSearch}
              onChange={(e) => setDimensionSearch(e.target.value)}
              placeholder="Search Dimensions..."
              className="w-full pl-8 pr-7 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-medium text-slate-700 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              id="search-dimensions-input"
            />
            {dimensionSearch && (
              <button onClick={() => setDimensionSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Scrollable list */}
          <div className="flex-1 overflow-y-auto max-h-48 border border-slate-100 rounded-lg p-1 space-y-1 bg-slate-50/50" id="dimensions-scroll-list">
            {filteredDimensionCols.map((col) => {
              const active = selectedDimensions.includes(col.name);
              return (
                <button
                  key={col.name}
                  onClick={() => handleToggleDimension(col.name)}
                  className={`w-full flex items-center justify-between text-left p-2 rounded-md transition-all text-[11px] font-semibold cursor-pointer ${
                    active
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-205/45'
                  }`}
                  id={`dim-toggle-${col.name}`}
                >
                  <div className="flex items-center gap-2 truncate">
                    {getColIcon(col.name)}
                    <span className="truncate">{col.name}</span>
                  </div>
                  {active && <span className="text-[9px] font-mono font-bold">Active</span>}
                </button>
              );
            })}
            {filteredDimensionCols.length === 0 && (
              <p className="text-[10px] text-slate-400 text-center py-4 font-medium">No dimensions match search</p>
            )}
          </div>
        </div>

        {/* METRICS SELECTOR */}
        <div className="flex flex-col flex-1 min-h-[220px]" id="metrics-selector-container">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold tracking-wider uppercase text-slate-400 font-mono">Metrics</span>
            <span className="text-[9px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-bold">{selectedMetrics.length} Selected</span>
          </div>

          {/* Search box */}
          <div className="relative mb-3">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={metricSearch}
              onChange={(e) => setDimensionSearch(e.target.value)} // Bind to local search
              placeholder="Search Metrics..."
              className="w-full pl-8 pr-7 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-medium text-slate-700 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              id="search-metrics-input"
            />
            {metricSearch && (
              <button onClick={() => setMetricSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Scrollable list */}
          <div className="flex-1 overflow-y-auto max-h-52 border border-slate-100 rounded-lg p-1 space-y-1 bg-slate-50/50" id="metrics-scroll-list">
            {filteredMetricCols.map((col) => {
              const active = selectedMetrics.includes(col.name);
              return (
                <button
                  key={col.name}
                  onClick={() => handleToggleMetric(col.name)}
                  className={`w-full flex items-center justify-between text-left p-2 rounded-md transition-all text-[11px] font-semibold cursor-pointer ${
                    active
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-205/45'
                  }`}
                  id={`met-toggle-${col.name}`}
                >
                  <div className="flex items-center gap-2 truncate">
                    <Hash className={`w-3.5 h-3.5 ${active ? 'text-white' : 'text-emerald-600'}`} />
                    <span className="truncate">{col.name}</span>
                  </div>
                  {active ? (
                    <span className="text-[9px] font-mono font-bold">Active</span>
                  ) : (
                    <span className="text-[9px] text-slate-400 font-mono uppercase">({col.type})</span>
                  )}
                </button>
              );
            })}
            {filteredMetricCols.length === 0 && (
              <p className="text-[10px] text-slate-400 text-center py-4 font-medium">No metrics match search</p>
            )}
          </div>
        </div>

        {/* Dynamic Info Panel Tip */}
        <div className="bg-amber-50/30 border border-amber-200/50 rounded-lg p-3 text-[10px] text-amber-800 leading-normal flex gap-1.5 items-start">
          <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
          <span>Select multiple dimensions to segment row indexes, and toggle metrics to display custom columns side by side.</span>
        </div>

      </div>

      {/* 2. Right Central Analytics Workspace Grid */}
      <div className="col-span-12 lg:col-span-9 flex flex-col gap-4" id="pivot-analytics-container">
        
        {/* Dynamic Filters and Split Control Header */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-3 shadow-2xs" id="pivot-top-headers">
          
          <div className="flex flex-wrap items-center justify-between gap-4">
            
            {/* Split & Filter status values */}
            <div className="flex flex-wrap items-center gap-3">
              
              {/* Dynamic Filter Badges List */}
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 min-h-[38px]">
                <span className="text-[10px] font-bold text-slate-405 font-mono uppercase mr-1">FILTER:</span>
                {activeFilters.length === 0 ? (
                  <span className="text-[11px] text-slate-400 font-medium italic">No interactive filter added</span>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {activeFilters.map((f) => (
                      <span key={f.key} className="inline-flex items-center gap-1 bg-indigo-50 border border-indigo-100 text-indigo-700 text-[10px] font-semibold px-2 py-0.5 rounded-md">
                        {f.key}: {f.value}
                        <button onClick={() => clearFilter(f.key)} className="text-indigo-400 hover:text-indigo-805 cursor-pointer">
                          <X className="w-2.5 h-2.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* SPLIT Dimension status */}
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 min-h-[38px]" id="split-tag-display">
                <span className="text-[10px] font-bold text-slate-405 font-mono uppercase mr-1">SPLIT:</span>
                {splitDimension ? (
                  <span className="inline-flex items-center gap-1 bg-emerald-50 border border-emerald-100 text-emerald-700 text-[10px] font-semibold px-2.5 py-0.5 rounded-md">
                    {splitDimension}
                    <button onClick={() => setSplitDimension('')} className="text-emerald-400 hover:text-emerald-805 cursor-pointer">
                      <X className="w-2.5 h-2.5" />
                    </button>
                  </span>
                ) : (
                  <span className="text-[11px] text-slate-400 font-medium italic">Single Dimension (1D)</span>
                )}
              </div>

            </div>

            {/* View Mode controls */}
            <div className="flex items-center bg-slate-100 rounded-lg p-1 border border-slate-250">
              <button
                onClick={() => setViewMode('totals')}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-[10px] font-bold transition-all cursor-pointer ${
                  viewMode === 'totals' ? 'bg-white text-slate-800 shadow-2xs' : 'text-slate-500 hover:text-slate-700'
                }`}
                title="View overall KPI totals"
              >
                <Hash className="w-3.5 h-3.5" />
                Totals
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-[10px] font-bold transition-all cursor-pointer ${
                  viewMode === 'table' ? 'bg-white text-slate-800 shadow-2xs' : 'text-slate-500 hover:text-slate-700'
                }`}
                title="View dynamic pivot grid"
              >
                <Grid className="w-3.5 h-3.5" />
                Table
              </button>
              <button
                onClick={() => setViewMode('line')}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-[10px] font-bold transition-all cursor-pointer ${
                  viewMode === 'line' ? 'bg-white text-slate-800 shadow-2xs' : 'text-slate-500 hover:text-slate-700'
                }`}
                title="View line charts"
              >
                <LineChart className="w-3.5 h-3.5" />
                Line Chart
              </button>
              <button
                onClick={() => setViewMode('bar')}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-[10px] font-bold transition-all cursor-pointer ${
                  viewMode === 'bar' ? 'bg-white text-slate-800 shadow-2xs' : 'text-slate-500 hover:text-slate-700'
                }`}
                title="View bar charts"
              >
                <BarChart3 className="w-3.5 h-3.5" />
                Bar Chart
              </button>
            </div>

          </div>

          {/* Expanded Config panel for filter addition and dynamic splitting */}
          <div className="pt-2 border-t border-slate-100 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            
            {/* Dimensions for Splitting list selector */}
            <div className="col-span-12 md:col-span-5 flex items-center gap-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase font-mono whitespace-nowrap">Choose Split:</span>
              <div className="flex flex-wrap gap-1">
                {availableSplitDimensions.map((col) => (
                  <button
                    key={col.name}
                    onClick={() => {
                      setSplitDimension(col.name);
                    }}
                    className={`px-2 py-1 rounded-md text-[10px] font-semibold cursor-pointer transition-colors border ${
                      splitDimension === col.name
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    + {col.name}
                  </button>
                ))}
                {availableSplitDimensions.length === 0 && (
                  <span className="text-[10px] text-slate-400 italic">No remaining unique dimensions</span>
                )}
              </div>
            </div>

            {/* Quick Interactive Filter Builder */}
            <div className="col-span-12 md:col-span-7 flex flex-wrap items-center gap-2 md:justify-end">
              <span className="text-[10px] font-bold text-slate-400 uppercase font-mono whitespace-nowrap">Add Filter:</span>
              <select
                value={addingFilterKey}
                onChange={(e) => {
                  setAddingFilterKey(e.target.value);
                  setAddingFilterValue(''); // clean value select
                }}
                className="bg-slate-50 border border-slate-200 rounded-md px-2 py-1 text-[11px] font-bold text-slate-600 focus:outline-none cursor-pointer max-w-[130px]"
              >
                <option value="">-- Dim --</option>
                {activeSource.columns.filter((c) => c.isDimension).map((c) => (
                  <option key={c.name} value={c.name}>{c.name}</option>
                ))}
              </select>

              {addingFilterKey && (
                <select
                  value={addingFilterValue}
                  onChange={(e) => setAddingFilterValue(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-md px-2 py-1 text-[11px] font-bold text-indigo-700 font-sans focus:outline-none cursor-pointer max-w-[140px]"
                >
                  <option value="">-- Val --</option>
                  {(dimensionUniqueValues[addingFilterKey] || []).map((val) => (
                    <option key={val} value={val}>{val}</option>
                  ))}
                </select>
              )}

              <button
                disabled={!addingFilterKey || !addingFilterValue}
                onClick={handleAddFilter}
                className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white rounded-md text-[10px] font-bold cursor-pointer flex items-center gap-1 shrink-0"
              >
                <Plus className="w-3 h-3" /> Filter
              </button>
            </div>

          </div>

        </div>

        {/* Dynamic Display Area */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-2xs min-h-[400px] flex flex-col justify-between" id="pivot-display-area">
          
          <div className="flex-1 p-4 md:p-6 flex flex-col justify-between">
            
            {/* Row index count overview details bar */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div>
                <h4 className="font-bold text-xs text-slate-800">
                  {viewMode === 'totals' && 'Overall KPI Summary'}
                  {viewMode === 'table' && 'Pivoted Segment Grid'}
                  {viewMode === 'line' && 'Multi-Line Analytics Plot'}
                  {viewMode === 'bar' && 'Multi-Series Bar Comparison'}
                </h4>
                <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                  Analyzing {filteredData.length} records of interest out of {activeSource.data.length} entries
                </p>
              </div>

              {/* Status information badge indicating healthy database matching */}
              <div className="flex items-center gap-1.5 text-[10px] text-emerald-600 bg-emerald-50/70 border border-emerald-100 px-2 py-0.5 rounded font-bold uppercase font-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                Computed Live
              </div>
            </div>

            {/* A. VIEW MODE: TOTALS BAR */}
            {viewMode === 'totals' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 my-auto pt-6" id="pivot-totals-layout">
                {selectedMetrics.map((met) => {
                  const val = overallTotals[met] || 0;
                  const isRevenue = met.toLowerCase().includes('revenue') || met.toLowerCase().includes('value');
                  const isRate = met.toLowerCase().includes('rate') || met.toLowerCase().includes('probability');
                  return (
                    <div key={met} className="bg-slate-50 border border-slate-200 rounded-xl p-5 hover:shadow-xs transition-shadow relative">
                      <p className="text-[10px] font-bold tracking-wider uppercase text-slate-400 font-mono">
                        Sum Total: {met}
                      </p>
                      <h3 className="text-3xl font-sans font-bold text-slate-800 mt-2">
                        {isRevenue && '$'}{val.toLocaleString()}{isRate && '%'}
                      </h3>
                      <p className="text-[10px] text-slate-500 mt-1">
                        Average of {filteredData.length} matching entries
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            {/* B. VIEW MODE: PIVOT TABLE GRID */}
            {viewMode === 'table' && (
              <div className="overflow-x-auto border border-slate-200/60 rounded-xl max-h-[500px]" id="pivot-table-layout">
                <table className="w-full text-left font-sans text-xs border-collapse">
                  
                  {/* Dynamic Compound Headers */}
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[10px] uppercase font-bold tracking-wider">
                      {/* Active Dimension columns */}
                      {selectedDimensions.map((dim) => (
                        <th key={dim} className="px-4 py-3 border-r border-slate-200 bg-slate-50/80">
                          {dim}
                        </th>
                      ))}

                      {/* Render Split values columns if active, else active simple metrics */}
                      {splitDimension ? (
                        activeSplitValues.map((sv) => (
                          selectedMetrics.map((met) => (
                            <th key={`${sv}-${met}`} className="px-4 py-3 border-r border-slate-200 font-mono text-indigo-750 text-right bg-indigo-50/20">
                              {met} <span className="block text-[8px] opacity-75 font-sans lowercase font-normal italic">({sv})</span>
                            </th>
                          ))
                        ))
                      ) : (
                        selectedMetrics.map((met) => (
                          <th key={met} className="px-4 py-3 text-right bg-slate-50 text-emerald-800 font-mono">
                            {met}
                          </th>
                        ))
                      )}
                    </tr>
                  </thead>

                  {/* Body data rows */}
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {pivotResults.map((summary, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                        
                        {/* Selected Row dimension cells */}
                        {selectedDimensions.map((dim) => (
                          <td key={dim} className="px-4 py-3 border-r border-slate-100 font-semibold text-slate-800 bg-slate-50/20">
                            {String(summary[dim] ?? '-')}
                          </td>
                        ))}

                        {/* Selected Metrics split or standard value cells */}
                        {splitDimension ? (
                          activeSplitValues.map((sv) => (
                            selectedMetrics.map((met) => {
                              const splitMetricKey = `${met} (${sv})`;
                              const val = summary[splitMetricKey] ?? 0;
                              const isRevenue = met.toLowerCase().includes('revenue') || met.toLowerCase().includes('value');
                              const isRate = met.toLowerCase().includes('rate') || met.toLowerCase().includes('probability');
                              return (
                                <td key={`${sv}-${met}`} className="px-4 py-3 border-r border-slate-100 text-right font-mono font-medium">
                                  {isRevenue && '$'}{val.toLocaleString()}{isRate && '%'}
                                </td>
                              );
                            })
                          ))
                        ) : (
                          selectedMetrics.map((met) => {
                            const val = summary[met] ?? 0;
                            const isRevenue = met.toLowerCase().includes('revenue') || met.toLowerCase().includes('value');
                            const isRate = met.toLowerCase().includes('rate');
                            return (
                              <td key={met} className="px-4 py-3 text-right font-mono font-medium text-slate-800 bg-emerald-50/5">
                                {isRevenue && '$'}{val.toLocaleString()}{isRate && '%'}
                              </td>
                            );
                          })
                        )}

                      </tr>
                    ))}

                    {/* No records fallback */}
                    {pivotResults.length === 0 && (
                      <tr>
                        <td colSpan={selectedDimensions.length + (splitDimension ? activeSplitValues.length * selectedMetrics.length : selectedMetrics.length)} className="text-center py-10 font-medium text-slate-400">
                          No matching records are available for pivoting under active filters. Try discarding active filters or selectors!
                        </td>
                      </tr>
                    )}
                  </tbody>

                </table>
              </div>
            )}

            {/* C. VIEW MODE: RECHARTS LINE */}
            {viewMode === 'line' && (
              <div className="w-full h-80 my-auto" id="pivot-line-recharts">
                <ResponsiveContainer width="100%" height="100%">
                  <RechartsLineChart data={pivotResults} margin={{ top: 20, right: 30, left: 10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey={chartXKey} tick={{ fontSize: 10 }} stroke="#94a3b8" />
                    <YAxis tick={{ fontSize: 10 }} stroke="#94a3b8" />
                    <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8, border: '1px solid #e2e8f0' }} />
                    <Legend wrapperStyle={{ fontSize: 10 }} />
                    
                    {splitDimension ? (
                      activeSplitValues.flatMap((sv, colorIdx) => (
                        selectedMetrics.map((met, metIdx) => {
                          const splitMetricKey = `${met} (${sv})`;
                          const strokeColor = `hsl(${(colorIdx * 137 + metIdx * 80) % 360}, 70%, 50%)`;
                          return (
                            <Line
                              key={splitMetricKey}
                              type="monotone"
                              dataKey={splitMetricKey}
                              name={splitMetricKey}
                              stroke={strokeColor}
                              strokeWidth={2}
                              activeDot={{ r: 5 }}
                            />
                          );
                        })
                      ))
                    ) : (
                      selectedMetrics.map((met, idx) => {
                        const strokeColor = idx === 0 ? '#4f46e5' : idx === 1 ? '#10b981' : '#f59e0b';
                        return (
                          <Line
                            key={met}
                            type="monotone"
                            dataKey={met}
                            stroke={strokeColor}
                            strokeWidth={2.5}
                            activeDot={{ r: 6 }}
                          />
                        );
                      })
                    )}
                  </RechartsLineChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* D. VIEW MODE: RECHARTS BAR */}
            {viewMode === 'bar' && (
              <div className="w-full h-80 my-auto" id="pivot-bar-recharts">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={pivotResults} margin={{ top: 20, right: 30, left: 10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey={chartXKey} tick={{ fontSize: 10 }} stroke="#94a3b8" />
                    <YAxis tick={{ fontSize: 10 }} stroke="#94a3b8" />
                    <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8, border: '1px solid #e2e8f0' }} />
                    <Legend wrapperStyle={{ fontSize: 10 }} />

                    {splitDimension ? (
                      activeSplitValues.flatMap((sv, colorIdx) => (
                        selectedMetrics.map((met, metIdx) => {
                          const splitMetricKey = `${met} (${sv})`;
                          const fillColor = `hsl(${(colorIdx * 137 + metIdx * 80) % 360}, 65%, 55%)`;
                          return (
                            <Bar
                              key={splitMetricKey}
                              dataKey={splitMetricKey}
                              name={splitMetricKey}
                              fill={fillColor}
                              radius={[4, 4, 0, 0]}
                            />
                          );
                        })
                      ))
                    ) : (
                      selectedMetrics.map((met, idx) => {
                        const fillColor = idx === 0 ? '#4f46e5' : idx === 1 ? '#10b981' : '#f59e0b';
                        return (
                          <Bar
                            key={met}
                            dataKey={met}
                            fill={fillColor}
                            radius={[4, 4, 0, 0]}
                          />
                        );
                      })
                    )}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

          </div>

          {/* Quick summary disclaimer footnote */}
          <div className="bg-slate-50 border-t border-slate-100 p-4 flex flex-col sm:flex-row justify-between items-center text-[10px] text-slate-400 font-mono gap-2">
            <span>Dynamic mapping uses standard Javascript aggregations on memory array caches</span>
            <span>Formatted in EST Zone • ISO-8601 Compliance</span>
          </div>

        </div>

      </div>

    </div>
  );
}
