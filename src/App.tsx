import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles,
  TrendingUp,
  Database,
  Sliders,
  Bell,
  Share2,
  Calendar,
  Layers,
  Search,
  Plus,
  ArrowRight,
  RefreshCw,
  Info,
  ChevronRight,
  PlusCircle,
  HelpCircle,
  X,
  FileText,
  MessageSquare,
  Sparkle
} from 'lucide-react';

import { DataSource, ChartWidget, ChatMessage, ExportConfig } from './types';
import { MOCK_DATA_SOURCES, DEFAULT_WIDGETS, DEFAULT_EXPORT_CONFIG, generateDateRange } from './data';
import Sidebar from './components/Sidebar';
import UploadModal from './components/UploadModal';
import ExportModal from './components/ExportModal';
import WidgetGrid from './components/WidgetGrid';
import PivotExplorer from './components/PivotExplorer';

export default function App() {
  // Page Routing & Multi-Source Context
  const [activeTab, setActiveTab] = useState<'dashboards' | 'library' | 'explorer' | 'pivot' | 'settings'>('dashboards');
  const [dataSources, setDataSources] = useState<DataSource[]>(MOCK_DATA_SOURCES);
  const [activeSourceId, setActiveSourceId] = useState<string>('ga4');
  
  // Dynamic report widgets relative to active source (with local overrides)
  const [widgetsMap, setWidgetsMap] = useState<Record<string, ChartWidget[]>>(DEFAULT_WIDGETS);
  
  // Modal selectors
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [exportConfig, setExportConfig] = useState<ExportConfig>(DEFAULT_EXPORT_CONFIG);

  // Global Date selection
  const [selectedDays, setSelectedDays] = useState<number>(30);
  const datesList = generateDateRange(selectedDays);

  // Search filter
  const [searchQuery, setSearchQuery] = useState('');

  // AI Assistant Copilot Local Chat
  const [chatInput, setChatInput] = useState('');
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'ai',
      text: "Hi! I am your Analytics Engine Copilot powered by Google Gemini. Query me in plain text (e.g., 'Plot return rates per product as a line chart' or 'Compare gross revenue over date as an area chart') to dynamically restructure your reports!",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [suggestedWidgetDraft, setSuggestedWidgetDraft] = useState<Omit<ChartWidget, 'id' | 'gridSpan'> | null>(null);

  // AI CEO/CFO Side-panel Explanation Drawer
  const [explainWidget, setExplainWidget] = useState<ChartWidget | null>(null);
  const [explainLoading, setExplainLoading] = useState(false);
  const [explainResult, setExplainResult] = useState<{
    summary: string;
    keyInsights: string[];
    actionItems: string[];
  } | null>(null);

  // Manual Custom Widget Builder State
  const [builderTitle, setBuilderTitle] = useState('');
  const [builderType, setBuilderType] = useState<'bar' | 'line' | 'area' | 'pie'>('bar');
  const [builderX, setBuilderX] = useState('');
  const [builderY, setBuilderY] = useState('');
  const [builderSeriesKey, setBuilderSeriesKey] = useState('');
  const [builderAggregate, setBuilderAggregate] = useState<'sum' | 'avg' | 'count'>('sum');
  const [builderSpan, setBuilderSpan] = useState<'full' | 'half' | 'third'>('half');
  const [builderColor, setBuilderColor] = useState<'primary' | 'secondary' | 'emerald' | 'warm'>('primary');

  // Currently Active Source Metadata
  const activeSource = dataSources.find((src) => src.id === activeSourceId) || dataSources[0];
  const activeWidgets = widgetsMap[activeSource.id] || [];

  // Initialize helper default selections when active source updates
  useEffect(() => {
    if (activeSource) {
      const dimensions = activeSource.columns.filter(c => c.isDimension);
      const metrics = activeSource.columns.filter(c => c.isMetric);
      if (dimensions.length > 0) setBuilderX(dimensions[0].name);
      if (metrics.length > 0) setBuilderY(metrics[0].name);
      setBuilderSeriesKey('');
      setBuilderTitle(`Aggregate ${metrics[0]?.name || 'Volume'} by ${dimensions[0]?.name || 'Category'}`);
    }
    // Clean preview suggested widgets
    setSuggestedWidgetDraft(null);
  }, [activeSourceId]);

  // Handle Widget Deletions
  const handleDeleteWidget = (id: string) => {
    const list = widgetsMap[activeSource.id] || [];
    setWidgetsMap({
      ...widgetsMap,
      [activeSource.id]: list.filter((w) => w.id !== id),
    });
  };

  // Handle Widget Customization Changes
  const handleUpdateWidget = (updated: ChartWidget) => {
    const list = widgetsMap[activeSource.id] || [];
    setWidgetsMap({
      ...widgetsMap,
      [activeSource.id]: list.map((w) => (w.id === updated.id ? updated : w)),
    });
  };

  // Manual Layout Appender
  const handleCreateWidgetManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!builderX || !builderY) return;

    const newWidget: ChartWidget = {
      id: `man-${Date.now()}`,
      title: builderTitle || `${builderY} by ${builderX}${builderSeriesKey ? ` split by ${builderSeriesKey}` : ''}`,
      subtitle: `Enterprise ${builderAggregate} Summary${builderSeriesKey ? ` grouped by ${builderSeriesKey}` : ''}`,
      type: builderType,
      xKey: builderX,
      yKey: builderY,
      seriesKey: builderSeriesKey || undefined,
      colorScheme: builderColor,
      aggregate: builderAggregate,
      gridSpan: builderSpan === 'full' ? 'full' : builderSpan === 'third' ? 'third' : 'half'
    };

    const currentList = widgetsMap[activeSource.id] || [];
    setWidgetsMap({
      ...widgetsMap,
      [activeSource.id]: [...currentList, newWidget]
    });

    // Reset Title and Series
    setBuilderTitle('');
    setBuilderSeriesKey('');
  };

  // Upload custom connector
  const handleUploadSuccess = (name: string, cols: any[], data: any[], suggested: any[]) => {
    const normalId = name.toLowerCase().replace(/\s+/g, '_');
    const newSource: DataSource = {
      id: normalId,
      name,
      icon: 'database',
      category: 'Product',
      sourceType: 'Custom Upload Map',
      description: `User-uploaded file of raw column schema tables featuring ${data.length} aggregated lines.`,
      status: 'Connected',
      columns: cols,
      data
    };

    // Construct default initial widgets recommended by AI
    const initWidgets: ChartWidget[] = suggested.map((sw: any, idx: number) => ({
      id: `ai-up-${idx}-${Date.now()}`,
      title: sw.title,
      subtitle: sw.subtitle || 'Automated Analytical Suggestion',
      type: sw.type as any,
      xKey: sw.xKey,
      yKey: sw.yKey,
      colorScheme: sw.colorScheme || 'emerald',
      aggregate: sw.aggregate || 'sum',
      gridSpan: idx === 0 ? 'full' : 'half'
    }));

    setDataSources([...dataSources, newSource]);
    setWidgetsMap({
      ...widgetsMap,
      [normalId]: initWidgets.length > 0 ? initWidgets : [
        {
          id: `default-${Date.now()}`,
          title: `Overview for ${name}`,
          type: 'bar',
          xKey: cols.find(c => c.isDimension)?.name || cols[0].name,
          yKey: cols.find(c => c.isMetric)?.name || cols[1].name,
          colorScheme: 'emerald',
          aggregate: 'sum',
          gridSpan: 'full'
        }
      ]
    });

    setActiveSourceId(normalId);
    setIsUploadOpen(false);
    setActiveTab('dashboards');
  };

  // AI Chat Copilot Query Trigger
  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const userMsg: ChatMessage = {
      id: `chat-${Date.now()}`,
      sender: 'user',
      text: chatInput,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setChatHistory((prev) => [...prev, userMsg]);
    setChatInput('');
    setAiGenerating(true);
    setSuggestedWidgetDraft(null);

    try {
      const response = await fetch('/api/gemini/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userQuery: userMsg.text,
          sourceName: activeSource.name,
          columns: activeSource.columns,
          sampleData: activeSource.data.slice(0, 10)
        })
      });

      if (!response.ok) {
        throw new Error('API Copilot logic error');
      }

      const result = await response.json();
      
      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: result.answer || 'Query completed. Mapped schema matches correctly.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setChatHistory((prev) => [...prev, aiMsg]);
      
      if (result.suggestedWidget) {
        setSuggestedWidgetDraft(result.suggestedWidget);
      }
    } catch (err: any) {
      setChatHistory((prev) => [
        ...prev,
        {
          id: `ai-err-${Date.now()}`,
          sender: 'ai',
          text: `Oops. I met with a connection difficulty: ${err.message || 'Please verify keys'}. Showing standard mock answer schema instead.`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setAiGenerating(false);
    }
  };

  // Append AI Copilot Draft Widget to Active canvas
  const handleAcceptAISuggested = () => {
    if (!suggestedWidgetDraft) return;
    const newWidget: ChartWidget = {
      id: `ai-copilot-${Date.now()}`,
      title: suggestedWidgetDraft.title,
      subtitle: suggestedWidgetDraft.subtitle || 'Google Gemini Synthetic recommendation',
      type: suggestedWidgetDraft.type as any,
      xKey: suggestedWidgetDraft.xKey,
      yKey: suggestedWidgetDraft.yKey,
      colorScheme: suggestedWidgetDraft.colorScheme as any || 'primary',
      aggregate: (suggestedWidgetDraft.aggregate as any) || 'sum',
      gridSpan: 'full'
    };

    const currentList = widgetsMap[activeSource.id] || [];
    setWidgetsMap({
      ...widgetsMap,
      [activeSource.id]: [...currentList, newWidget]
    });
    setSuggestedWidgetDraft(null);

    // Render alert bubble
    alert('AI metric widget added to dashboard canvas!');
  };

  // AI Statistical CEO Slide-over Explainer Panel trigger
  const handleTriggerAIExplain = async (widget: ChartWidget, aggregatedData: any[]) => {
    setExplainWidget(widget);
    setExplainLoading(true);
    setExplainResult(null);

    try {
      const response = await fetch('/api/gemini/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: widget.title,
          xKey: widget.xKey,
          yKey: widget.yKey,
          type: widget.type,
          aggregatedData: aggregatedData.slice(0, 15) // take primary values
        })
      });

      if (!response.ok) {
        throw new Error('Explainer connection timeout');
      }

      const data = await response.json();
      setExplainResult(data);
    } catch (err: any) {
      setExplainResult({
        summary: "An analytical aggregation mapping is computed. [Details] Set your actual Google Gemini API configuration in General settings to produce live deep insights.",
        keyInsights: [
          "Data columns extracted sum total trends cleanly.",
          "Chart outlines high-density operational intervals."
        ],
        actionItems: [
          "Refine dates scope to trigger automatic management alerts."
        ]
      });
    } finally {
      setExplainLoading(false);
    }
  };

  const handleQuickQuestion = (questionText: string) => {
    setChatInput(questionText);
  };

  // Dynamic Bento Metrics values (KPI calculation)
  const calculateAggregateStat = (metricName: string, format: 'currency' | 'number' | 'percentage'): string => {
    const list = activeSource.data;
    if (list.length === 0) return '0';
    const sum = list.reduce((acc, row) => acc + (Number(row[metricName]) || 0), 0);
    const avg = sum / list.length;

    if (format === 'currency') {
      return `$${(sum / 10).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
    }
    if (format === 'percentage') {
      return `${avg.toFixed(2)}%`;
    }
    return Math.floor(avg * 10).toLocaleString();
  };

  return (
    <div className="bg-slate-50 text-slate-900 font-sans text-xs overflow-hidden h-screen w-screen flex flex-col">
      
      {/* Top corporate navigation mapping the mockup exactly */}
      <header className="sticky top-0 w-full z-40 bg-white border-b border-slate-200 shadow-xs flex items-center justify-between h-16 px-6 gap-4">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-indigo-600 text-2xl font-bold">query_stats</span>
            <span className="font-sans text-base font-bold text-slate-800">Analytics Engine</span>
          </div>
          <div className="h-6 w-px bg-slate-200 mx-2" />
          <nav className="hidden md:flex items-center gap-6">
            <button
              onClick={() => setActiveTab('dashboards')}
              className={`font-sans font-semibold tracking-wide uppercase text-[10px] ${
                activeTab === 'dashboards' ? 'text-indigo-600 border-b-2 border-indigo-600 pb-1' : 'text-slate-500 hover:text-indigo-600'
              }`}
            >
              Overview
            </button>
            <button
              onClick={() => setActiveTab('library')}
              className={`font-sans font-semibold tracking-wide uppercase text-[10px] ${
                activeTab === 'library' ? 'text-indigo-600 border-b-2 border-indigo-600 pb-1' : 'text-slate-500 hover:text-indigo-600'
              }`}
            >
              Metric Connectors
            </button>
            <button
              onClick={() => setActiveTab('explorer')}
              className={`font-sans font-semibold tracking-wide uppercase text-[10px] ${
                activeTab === 'explorer' ? 'text-indigo-600 border-b-2 border-indigo-600 pb-1' : 'text-slate-500 hover:text-indigo-600'
              }`}
            >
              Raw Rows Map
            </button>
          </nav>
        </div>

        {/* Search header & configuration triggers */}
        <div className="flex items-center gap-4">
          <div className="hidden lg:flex items-center bg-slate-50 px-3.5 py-1.5 rounded-full border border-slate-200">
            <Search className="w-4 h-4 text-slate-400 mr-2" />
            <input
              type="text"
              placeholder="Search workspaces..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-transparent border-none focus:outline-none text-xs w-56 text-slate-700 placeholder-slate-400"
            />
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => alert(`Active reports dates are set to standard ${selectedDays}-day intervals.`)}
              className="p-1.5 hover:bg-slate-100 rounded-full text-slate-500"
              title="Alert Notifications"
            >
              <Bell className="w-4 h-4" />
            </button>
            <button
              onClick={() => setIsExportOpen(true)}
              className="p-1.5 hover:bg-slate-100 rounded-full text-slate-500"
              title="Global Export Options"
            >
              <Share2 className="w-4 h-4" />
            </button>

            <div className="h-6 w-px bg-slate-200 mx-1" />
            <div className="flex items-center gap-2">
              <img
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuDcz_ETXCPuSWWjdRxHBWDULYu6o5zYReyuE0bfNcYT2qkz4apry7V-7j3UdoWcfua2-UNvYPzNt3hOtb21Tkfee3NWNR5xvL5wkVxYR8HTPa5N7x-4XZJ6XKSAzCjpLpUdHk_OZtzpDwejYf1YLGEbXBK2oAjke4YvCY5eWJ6Grq0X3LXkcNc22wB7Z444i5WYNs3Zg9wv-wtL0hj0n_zFA2znoodtUJPGifRVsqz-u4PDeSSN5esWojrh-lu6YjxZd9BuKU6DHA"
                alt="Profile Avatar"
                className="w-8 h-8 rounded-full object-cover ring-2 ring-indigo-50"
              />
              <span className="hidden sm:inline font-bold text-xs text-slate-700">AE Officer ({activeSourceId.toUpperCase()})</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Framework body */}
      <div className="flex h-[calc(100vh-64px)] overflow-hidden">
        
        {/* Left Side menu navigation */}
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          onNewAnalysis={() => {
            setActiveTab('dashboards');
            // Suggest first dynamic AI chat
            handleQuickQuestion(`Explain ${activeSource.name} schema details and suggest 3 high-performance charts to construct.`);
          }}
          onUploadCustom={() => setIsUploadOpen(true)}
        />

        {/* Right Fluid Analytical Canvas */}
        <main className="ml-70 flex-1 overflow-y-auto bg-slate-50 p-6 relative">
          <div className="max-w-[1440px] mx-auto space-y-6 pb-24">
            
            {/* Top status bar alert to configure API keys if missing */}
            {!process.env.GEMINI_API_KEY && (
              <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-3 px-4 flex items-center justify-between shadow-xs">
                <div className="flex items-center gap-2 text-indigo-700">
                  <Info className="w-4 h-4 shrink-0" />
                  <span className="font-sans font-semibold text-[11px]">
                    No Gemini API Secrets Detected. Running inside safe static offline Sandbox mode. Paste GEMINI_API_KEY inside Settings &gt; Secrets to launch the live AI Report Copilot!
                  </span>
                </div>
                <button
                  onClick={() => setActiveTab('settings')}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-1.5 rounded-lg text-[10px] font-bold transition-all shadow-sm cursor-pointer"
                >
                  Configure Secrets
                </button>
              </div>
            )}

            {/* Render conditional tab components */}
            <AnimatePresence mode="wait">
              {activeTab === 'dashboards' && (
                <motion.div
                  key="dashboards"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-6"
                >
                  
                  {/* Dashboard top header filter row */}
                  <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] uppercase font-mono bg-indigo-50 text-indigo-700 font-bold px-2 py-0.5 rounded">
                          {activeSource.sourceType}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">Status: Active & Syncing</span>
                      </div>
                      <h2 className="font-sans text-slate-900 text-lg font-bold mt-1">
                        Report Overview ({activeSource.name})
                      </h2>
                      <p className="text-slate-500 text-xs">Analyze current variables, dynamic formulas, and automated metrics models.</p>
                    </div>

                    {/* Date picker element mimicking mockup specs */}
                    <div className="flex items-center gap-2">
                      <div className="flex bg-white border border-slate-200 rounded-lg p-1 shadow-sm">
                        {([15, 30, 90] as const).map((days) => (
                          <button
                            key={days}
                            onClick={() => setSelectedDays(days)}
                            className={`px-3 py-1 rounded text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                              selectedDays === days
                                ? 'bg-indigo-50 text-indigo-700 shadow-xs'
                                : 'text-slate-500 hover:bg-slate-50'
                            }`}
                          >
                            Last {days} Days
                          </button>
                        ))}
                      </div>

                      <button
                        onClick={() => setIsExportOpen(true)}
                        className="bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 px-3.5 py-2 rounded-lg text-xs font-bold font-sans flex items-center gap-1.5 shadow-sm cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5 text-slate-500" />
                        Share Report
                      </button>
                    </div>
                  </div>

                  {/* Bento Metric KPI highlights panel */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    
                    {activeSourceId === 'ga4' ? (
                      <>
                        <div className="bg-white border border-slate-200 rounded-xl p-4 relative hover:shadow-md transition-all shadow-sm">
                          <p className="text-[10px] font-bold tracking-wider uppercase text-slate-400">Total User Sessions</p>
                          <h3 className="text-xl font-bold font-sans text-slate-800 mt-1">{calculateAggregateStat('Sessions', 'number')}</h3>
                          <div className="mt-2 text-emerald-600 text-[10px] font-bold flex items-center gap-0.5">
                            <TrendingUp className="w-3 h-3" /> +12.4% vs last period
                          </div>
                        </div>
                        <div className="bg-white border border-slate-200 rounded-xl p-4 relative hover:shadow-md transition-all shadow-sm">
                          <p className="text-[10px] font-bold tracking-wider uppercase text-slate-400">Funnel Session Duration</p>
                          <h3 className="text-xl font-bold font-sans text-slate-800 mt-1">{calculateAggregateStat('AvgSessionDuration', 'number')}s</h3>
                          <div className="mt-2 text-slate-500 text-[10px] font-bold flex items-center gap-0.5">
                            Stable avg engagement
                          </div>
                        </div>
                        <div className="bg-white border border-slate-200 rounded-xl p-4 relative hover:shadow-md transition-all shadow-sm">
                          <p className="text-[10px] font-bold tracking-wider uppercase text-slate-400">Conversion Funnels Effectiveness</p>
                          <h3 className="text-xl font-bold font-sans text-slate-800 mt-1">{calculateAggregateStat('ConversionRate', 'percentage')}</h3>
                          <div className="mt-2 text-emerald-600 text-[10px] font-bold flex items-center gap-0.5">
                            <TrendingUp className="w-3 h-3" /> +3.5% conversion increase
                          </div>
                        </div>
                        <div className="bg-white border border-slate-200 rounded-xl p-4 relative hover:shadow-md transition-all shadow-sm">
                          <p className="text-[10px] font-bold tracking-wider uppercase text-slate-400">Standard Refined Bounce Rate</p>
                          <h3 className="text-xl font-bold font-sans text-slate-800 mt-1">{calculateAggregateStat('BounceRate', 'percentage')}</h3>
                          <div className="mt-2 text-slate-500 text-[10px] font-bold flex items-center gap-0.5">
                            Ideal low retention threshold
                          </div>
                        </div>
                      </>
                    ) : activeSourceId === 'salesforce' ? (
                      <>
                        <div className="bg-white border border-slate-200 rounded-xl p-4 relative hover:shadow-md transition-all shadow-sm">
                          <p className="text-[10px] font-bold tracking-wider uppercase text-slate-400">Enterprise Pipeline Sum</p>
                          <h3 className="text-xl font-bold font-sans text-slate-800 mt-1">{calculateAggregateStat('PipelineValue', 'currency')}</h3>
                          <div className="mt-2 text-emerald-600 text-[10px] font-bold flex items-center gap-0.5">
                            <TrendingUp className="w-3 h-3" /> Active proposal quotes
                          </div>
                        </div>
                        <div className="bg-white border border-slate-200 rounded-xl p-4 relative hover:shadow-md transition-all shadow-sm">
                          <p className="text-[10px] font-bold tracking-wider uppercase text-slate-400">Sticking Days in Active Stage</p>
                          <h3 className="text-xl font-bold font-sans text-slate-800 mt-1">{calculateAggregateStat('DaysInStage', 'number')} Days</h3>
                          <div className="mt-2 text-rose-500 text-[10px] font-bold flex items-center gap-0.5">
                            Identifying transaction bottlenecks
                          </div>
                        </div>
                        <div className="bg-white border border-slate-200 rounded-xl p-4 relative hover:shadow-md transition-all shadow-sm">
                          <p className="text-[10px] font-bold tracking-wider uppercase text-slate-400">Aggregated Team Opportunity Count</p>
                          <h3 className="text-xl font-bold font-sans text-slate-800 mt-1">{calculateAggregateStat('DealCount', 'number')} Deals</h3>
                          <div className="mt-2 text-emerald-600 text-[10px] font-bold flex items-center gap-0.5">
                            Growth Enterprise Tier
                          </div>
                        </div>
                        <div className="bg-white border border-slate-200 rounded-xl p-4 relative hover:shadow-md transition-all shadow-sm">
                          <p className="text-[10px] font-bold tracking-wider uppercase text-slate-400">CFO Win Probability Indicator</p>
                          <h3 className="text-xl font-bold font-sans text-slate-800 mt-1">{calculateAggregateStat('WinProbability', 'percentage')}</h3>
                          <div className="mt-2 text-slate-500 text-[10px] font-bold flex items-center gap-0.5">
                            Calculated forecast metrics
                          </div>
                        </div>
                      </>
                    ) : activeSourceId === 'shopify' ? (
                      <>
                        <div className="bg-white border border-slate-200 rounded-xl p-4 relative hover:shadow-md transition-all shadow-sm">
                          <p className="text-[10px] font-bold tracking-wider uppercase text-slate-400">Gross Store Checkout Sales</p>
                          <h3 className="text-xl font-bold font-sans text-slate-800 mt-1">{calculateAggregateStat('GrossRevenue', 'currency')}</h3>
                          <div className="mt-2 text-emerald-600 text-[10px] font-bold flex items-center gap-0.5">
                            <TrendingUp className="w-3 h-3" /> Retail orders boost
                          </div>
                        </div>
                        <div className="bg-white border border-slate-200 rounded-xl p-4 relative hover:shadow-md transition-all shadow-sm">
                          <p className="text-[10px] font-bold tracking-wider uppercase text-slate-400">Aggregated Checkout Invoice Count</p>
                          <h3 className="text-xl font-bold font-sans text-slate-800 mt-1">{calculateAggregateStat('OrderCount', 'number')} Sales</h3>
                          <div className="mt-2 text-rose-500 text-[10px] font-bold flex items-center gap-0.5">
                            Weekly order processing
                          </div>
                        </div>
                        <div className="bg-white border border-slate-200 rounded-xl p-4 relative hover:shadow-md transition-all shadow-sm">
                          <p className="text-[10px] font-bold tracking-wider uppercase text-slate-400">Mathematical Average Cart Size</p>
                          <h3 className="text-xl font-bold font-sans text-slate-800 mt-1">$134.50</h3>
                          <div className="mt-2 text-emerald-600 text-[10px] font-bold flex items-center gap-0.5">
                            Productivity segment boost
                          </div>
                        </div>
                        <div className="bg-white border border-slate-200 rounded-xl p-4 relative hover:shadow-md transition-all shadow-sm">
                          <p className="text-[10px] font-bold tracking-wider uppercase text-slate-400">Product Return Refund Request Rate</p>
                          <h3 className="text-xl font-bold font-sans text-slate-800 mt-1">{calculateAggregateStat('ReturnRate', 'percentage')}</h3>
                          <div className="mt-2 text-slate-500 text-[10px] font-bold flex items-center gap-0.5">
                            Below critical limit
                          </div>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="bg-white border border-slate-200 rounded-xl p-4 relative hover:shadow-md transition-all shadow-sm animate-fade-in">
                          <p className="text-[10px] font-bold tracking-wider uppercase text-slate-400">Custom Row Count</p>
                          <h3 className="text-xl font-bold font-sans text-slate-800 mt-1">{activeSource.data?.length || 0} Lines</h3>
                          <div className="mt-2 text-emerald-600 text-[10px] font-bold flex items-center gap-0.5">
                            Loaded database context
                          </div>
                        </div>
                        <div className="bg-white border border-slate-200 rounded-xl p-4 relative hover:shadow-md transition-all shadow-sm">
                          <p className="text-[10px] font-bold tracking-wider uppercase text-slate-400">Detected Columns</p>
                          <h3 className="text-xl font-bold font-sans text-slate-800 mt-1">{activeSource.columns?.length || 0} Columns</h3>
                          <div className="mt-2 text-slate-500 text-[10px] font-bold flex items-center gap-0.5">
                            Custom spreadsheet matrix
                          </div>
                        </div>
                        <div className="bg-white border border-slate-200 rounded-xl p-4 relative hover:shadow-md transition-all shadow-sm">
                          <p className="text-[10px] font-bold tracking-wider uppercase text-slate-400">Quality Numeric Metrics</p>
                          <h3 className="text-xl font-bold font-sans text-slate-800 mt-1">
                            {activeSource.columns?.filter(c => c.isMetric).length || 0} Fields
                          </h3>
                          <div className="mt-2 text-emerald-600 text-[10px] font-bold flex items-center gap-0.5">
                            Quantitative variables
                          </div>
                        </div>
                        <div className="bg-white border border-slate-200 rounded-xl p-4 relative hover:shadow-md transition-all shadow-sm">
                          <p className="text-[10px] font-bold tracking-wider uppercase text-slate-400">Data Source Connector Type</p>
                          <h3 className="text-xl font-bold font-sans text-slate-800 mt-1 truncate">Custom Sheet</h3>
                          <div className="mt-2 text-slate-500 text-[10px] font-bold flex items-center gap-0.5">
                            AI suggested reports active
                          </div>
                        </div>
                      </>
                    )}

                  </div>

                  {/* Manual metric canvas card builder */}
                  <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
                    <div className="flex items-center gap-2 mb-3">
                      <PlusCircle className="w-4 h-4 text-indigo-600" />
                      <h3 className="font-sans text-xs font-bold text-slate-800">Manual Interactive Chart Builder</h3>
                    </div>
                    <form onSubmit={handleCreateWidgetManual} className="grid grid-cols-2 lg:grid-cols-6 gap-3 items-end">
                      
                      <div className="col-span-2 lg:col-span-2">
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Widget Custom Title</label>
                        <input
                          type="text"
                          value={builderTitle}
                          onChange={(e) => setBuilderTitle(e.target.value)}
                          placeholder="e.g. Sessions Grouped by region option"
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs text-slate-700 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">X Axis (Dimension)</label>
                        <select
                          value={builderX}
                          onChange={(e) => setBuilderX(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs text-slate-700 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                        >
                          {activeSource.columns.filter(c => c.isDimension).map((c) => (
                            <option key={c.name} value={c.name}>{c.name}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Y Axis (Metric)</label>
                        <select
                          value={builderY}
                          onChange={(e) => setBuilderY(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs text-slate-700 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                        >
                          {activeSource.columns.filter(c => c.isMetric).map((c) => (
                            <option key={c.name} value={c.name}>{c.name}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Split Dimension</label>
                        <select
                          value={builderSeriesKey}
                          onChange={(e) => setBuilderSeriesKey(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs text-slate-700 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                        >
                          <option value="">None (Single 1D)</option>
                          {activeSource.columns.filter(c => c.isDimension && c.name !== builderX).map((c) => (
                            <option key={c.name} value={c.name}>{c.name}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Chart Format</label>
                        <select
                          value={builderType}
                          onChange={(e) => setBuilderType(e.target.value as any)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs text-slate-700 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                        >
                          <option value="bar">Bar Chart</option>
                          <option value="line">Line Chart</option>
                          <option value="area">Area Chart</option>
                          <option value="pie">Pie Chart</option>
                        </select>
                      </div>

                      <button
                        type="submit"
                        className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1 shadow-sm cursor-pointer w-full hover:shadow"
                      >
                        <Plus className="w-3.5 h-3.5" /> Append Card
                      </button>
                    </form>
                  </div>

                  {/* Dynamic Recharts Grid widgets */}
                  <WidgetGrid
                    widgets={activeWidgets}
                    rawData={activeSource.data}
                    columns={activeSource.columns}
                    onDeleteWidget={handleDeleteWidget}
                    onUpdateWidget={handleUpdateWidget}
                    onTriggerAIExplain={handleTriggerAIExplain}
                  />

                  {/* Corporate AI Assistant prompt section */}
                  <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 shadow-sm">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-indigo-600" /> 
                        <div>
                          <h4 className="font-sans text-xs font-bold text-slate-800">AI Analytics Copilot</h4>
                          <p className="text-[10px] text-slate-400">Talk directly to Google Gemini to auto-inject charts with correct bindings.</p>
                        </div>
                      </div>
                      <span className="text-[10px] uppercase font-mono text-indigo-700 font-semibold bg-indigo-50 px-2 py-0.5 rounded">
                        Model: gemini-3.5-flash
                      </span>
                    </div>

                    {/* Chat log wrapper with animated list items */}
                    <div className="space-y-3 max-h-56 overflow-y-auto p-1">
                      {chatHistory.map((msg, index) => (
                        <div
                          key={msg.id}
                          className={`flex gap-3 text-xs leading-relaxed max-w-4xl ${
                            msg.sender === 'user' ? 'ml-auto flex-row-reverse' : ''
                          }`}
                        >
                          <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                            msg.sender === 'user' ? 'bg-indigo-50 text-indigo-700' : 'bg-slate-100 text-indigo-600'
                          }`}>
                            {msg.sender === 'user' ? 'U' : <Sparkles className="w-4 h-4" />}
                          </div>
                          <div className={`p-3 rounded-xl border ${
                            msg.sender === 'user'
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : 'bg-slate-50 text-slate-800 border-slate-200'
                          }`}>
                            <p className="font-sans whitespace-pre-wrap">{msg.text}</p>
                            <span className={`block text-[8px] mt-1.5 font-mono ${
                              msg.sender === 'user' ? 'text-white/60 text-right' : 'text-slate-400'
                            }`}>
                              {msg.timestamp}
                            </span>
                          </div>
                        </div>
                      ))}

                      {/* Gemini active computation spinner */}
                      {aiGenerating && (
                        <div className="flex gap-3 text-xs max-w-2xl animate-pulse">
                          <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          </div>
                          <div className="bg-slate-50 text-slate-500 p-3 rounded-xl border border-slate-200 flex-1">
                            Thinking... Gemini is inspecting column metrics and formatting Recharts config.
                          </div>
                        </div>
                      )}
                    </div>

                    {/* AI suggested draft alert popup card */}
                    {suggestedWidgetDraft && (
                      <div className="bg-indigo-50/50 border border-indigo-5050 p-4 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-in fade-in duration-300">
                        <div className="flex items-start gap-3">
                          <div className="w-9 h-9 bg-white border border-slate-200 rounded-lg text-indigo-600 flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined">analytics</span>
                          </div>
                          <div>
                            <p className="font-sans text-[11px] font-bold text-slate-800">Suggested AI Chart Draft</p>
                            <p className="text-[10px] text-slate-500">
                              Title: <strong>{suggestedWidgetDraft.title}</strong> • Y axis ({suggestedWidgetDraft.yKey}) mapped on X axis ({suggestedWidgetDraft.xKey}) as <strong>{suggestedWidgetDraft.type} Chart</strong> via aggregate {suggestedWidgetDraft.aggregate}.
                            </p>
                          </div>
                        </div>

                        <div className="flex gap-2">
                          <button
                            onClick={() => setSuggestedWidgetDraft(null)}
                            className="px-3 py-1.5 border border-slate-200 text-slate-500 text-[10px] font-bold rounded-lg hover:bg-slate-50 cursor-pointer"
                          >
                            Discard
                          </button>
                          <button
                            onClick={handleAcceptAISuggested}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 text-[10px] font-bold rounded-lg cursor-pointer"
                          >
                            Add to Dashboard
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Preconfigured quick suggestions layout */}
                    <div className="space-y-1.5">
                      <p className="text-[10px] font-bold uppercase text-slate-400 font-mono">Ask Copilot quick questions:</p>
                      <div className="flex flex-wrap gap-2">
                        {activeSourceId === 'ga4' && (
                          <>
                            <button
                              onClick={() => handleQuickQuestion("Compare GA4 Sessions and BounceRate grouped by Region as bar chart")}
                              className="bg-slate-100 hover:bg-indigo-50 text-indigo-600 border border-slate-200/45 px-2.5 py-1.5 rounded-lg text-[10px] font-semibold transition-colors cursor-pointer"
                            >
                              📊 Compare Sessions over Region (Bar Chart)
                            </button>
                            <button
                              onClick={() => handleQuickQuestion("Plot ConversionRate per Device as a donut pie chart")}
                              className="bg-slate-100 hover:bg-indigo-50 text-indigo-600 border border-slate-200/45 px-2.5 py-1.5 rounded-lg text-[10px] font-semibold transition-colors cursor-pointer"
                            >
                              🍩 Conversion rate by Device (Pie Chart)
                            </button>
                          </>
                        )}
                        {activeSourceId === 'salesforce' && (
                          <>
                            <button
                              onClick={() => handleQuickQuestion("Plot CRM PipelineValue per DealOwner AE as area chart")}
                              className="bg-slate-100 hover:bg-indigo-50 text-indigo-600 border border-slate-200/45 px-2.5 py-1.5 rounded-lg text-[10px] font-semibold transition-colors cursor-pointer"
                            >
                              📈 CRM Pipeline by Sales AE (Area)
                            </button>
                            <button
                              onClick={() => handleQuickQuestion("Compare active DaysInStage across different stages as column chart")}
                              className="bg-slate-100 hover:bg-indigo-50 text-indigo-600 border border-slate-200/45 px-2.5 py-1.5 rounded-lg text-[10px] font-semibold transition-colors cursor-pointer"
                            >
                              ⏳ Days in CRM Stage comparison
                            </button>
                          </>
                        )}
                        {activeSourceId === 'shopify' && (
                          <>
                            <button
                              onClick={() => handleQuickQuestion("Compare Shopify GrossRevenue over ProductGroup as line chart")}
                              className="bg-slate-100 hover:bg-indigo-50 text-indigo-600 border border-slate-200/45 px-2.5 py-1.5 rounded-lg text-[10px] font-semibold transition-colors cursor-pointer"
                            >
                              👕 Revenue over Product categories (Line)
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => handleQuickQuestion("Explain current dashboard performance summary in 1 CFO bullet points")}
                          className="bg-slate-100 hover:bg-indigo-50 text-indigo-600 border border-slate-200/45 px-2.5 py-1.5 rounded-lg text-[10px] font-semibold transition-colors cursor-pointer"
                        >
                          🧠 CFO executive performance breakdown
                        </button>
                      </div>
                    </div>

                    <form onSubmit={handleSendChat} className="flex gap-2 relative">
                      <input
                        type="text"
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        placeholder="Type standard queries, e.g. 'Plot ConversionRate over Region as bar chart'..."
                        className="flex-1 bg-slate-50 border border-slate-200 text-xs p-3 px-4 rounded-xl text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                      <button
                        type="submit"
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-5 rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer h-11 hover:shadow shadow-sm"
                      >
                        Send Prompt <ArrowRight className="w-4 h-4" />
                      </button>
                    </form>
                  </div>

                </motion.div>
              )}

              {activeTab === 'library' && (
                <motion.div
                  key="library"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-6"
                >
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-3">
                    <div>
                      <h2 className="font-sans text-lg font-bold text-slate-900">Metric Connectors Library</h2>
                      <p className="text-xs text-slate-500">Track physical databases, API pipelines, and connected corporate warehouses.</p>
                    </div>
                    <button
                      onClick={() => setIsUploadOpen(true)}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-2.5 px-4 rounded-xl flex items-center gap-1.5 cursor-pointer shadow-sm hover:shadow"
                    >
                      <Plus className="w-4 h-4" /> Connect Custom DB
                    </button>
                  </div>

                  <div className="grid grid-cols-12 gap-6">
                    {/* Database selector panels */}
                    <div className="col-span-12 lg:col-span-5 space-y-4">
                      <h3 className="text-[10px] font-bold tracking-wider uppercase text-slate-400 font-mono">Available Enterprise Sources</h3>
                      
                      {dataSources.map((src) => {
                        const isSelected = src.id === activeSourceId;
                        return (
                          <div
                            key={src.id}
                            onClick={() => setActiveSourceId(src.id)}
                            className={`group cursor-pointer p-4 rounded-xl border hover:shadow-sm bg-white transition-all relative overflow-hidden ${
                              isSelected ? 'border-indigo-600 bg-indigo-50/15 ring-1 ring-indigo-500' : 'border-slate-200'
                            }`}
                          >
                            <div className="flex items-start gap-4">
                              <div className="w-10 h-10 bg-slate-100 text-indigo-600 rounded-lg flex items-center justify-center shrink-0 group-hover:bg-indigo-50 transition-colors">
                                <span className="material-symbols-outlined text-2xl">
                                  {src.id === 'ga4' ? 'analytics' : src.id === 'salesforce' ? 'cloud_done' : src.id === 'shopify' ? 'shopping_bag' : 'database'}
                                </span>
                              </div>
                              <div className="flex-1">
                                <div className="flex items-center justify-between">
                                  <h4 className="font-bold text-xs text-slate-800">{src.name}</h4>
                                  <span className={`px-2 py-0.5 text-[8px] font-bold rounded-full uppercase ${
                                    src.status === 'Connected' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-500'
                                  }`}>
                                    {src.status}
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{src.description}</p>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Right column showing column mapping metrics / dimensions definitions */}
                    <div className="col-span-12 lg:col-span-7 bg-white border border-slate-200 rounded-xl flex flex-col p-6 space-y-4 shadow-sm">
                      <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                        <div className="w-9 h-9 bg-slate-100 text-indigo-650 rounded-all flex items-center justify-center">
                          <span className="material-symbols-outlined text-lg">
                            {activeSourceId === 'ga4' ? 'analytics' : activeSourceId === 'salesforce' ? 'cloud_done' : activeSourceId === 'shopify' ? 'shopping_bag' : 'database'}
                          </span>
                        </div>
                        <div>
                          <h3 className="font-sans text-xs font-bold text-slate-800">{activeSource.name} Columns</h3>
                          <p className="text-[10px] text-slate-400">
                            Total columns logged: {activeSource.columns.length} columns, {activeSource.data.length} records.
                          </p>
                        </div>
                      </div>

                      {/* Displaying detailed rows */}
                      <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto pr-1">
                        {activeSource.columns.map((col) => (
                           <div key={col.name} className="py-2.5 flex items-center justify-between group hover:bg-slate-50/50 px-1 rounded transition-colors">
                            <div className="flex items-center gap-3">
                              <span className={`w-5 h-5 font-mono text-[9px] font-bold rounded flex items-center justify-center ${
                                col.isMetric ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-indigo-50 text-indigo-700 border border-indigo-100'
                              }`}>
                                {col.isMetric ? 'M' : 'D'}
                              </span>
                              <div>
                                <p className="text-xs font-bold text-slate-700">
                                  {col.name} <span className="text-[10px] uppercase text-slate-400 font-mono font-medium">({col.type})</span>
                                </p>
                                <p className="text-[10px] text-slate-400">{col.description}</p>
                              </div>
                            </div>

                            <button
                              onClick={() => {
                                if (col.isMetric) {
                                  setBuilderY(col.name);
                                } else {
                                  setBuilderX(col.name);
                                }
                                setActiveTab('dashboards');
                              }}
                              className="opacity-0 group-hover:opacity-100 px-3 py-1 bg-indigo-50 text-indigo-600 font-bold text-[9px] tracking-wider uppercase rounded-lg hover:bg-indigo-600 hover:text-white transition-all cursor-pointer shadow-2xs"
                            >
                              Map Axis
                            </button>
                          </div>
                        ))}
                      </div>

                      <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-lg flex items-center justify-between text-[11px] shadow-xs">
                        <span className="text-slate-500">Schema integrity is healthy. Automatic backups hourly.</span>
                        <button
                          onClick={() => console.log('Synchronized local database caches successfully!')}
                          className="text-indigo-650 font-bold hover:underline cursor-pointer flex items-center gap-1"
                        >
                          <RefreshCw className="w-3.5 h-3.5" /> Sync Connector
                        </button>
                      </div>
                    </div>

                  </div>
                </motion.div>
              )}

              {activeTab === 'explorer' && (
                <motion.div
                  key="explorer"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-6"
                >
                  <div className="flex justify-between items-end">
                    <div>
                      <h2 className="font-sans text-lg font-bold text-slate-900">{activeSource.name} Spreadsheet</h2>
                      <p className="text-xs text-slate-500">Auditing database ground-truth records directly. Showing raw values.</p>
                    </div>
                    <div className="flex bg-white border border-slate-200 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 gap-1.5 shadow-sm">
                      <Database className="w-4 h-4 text-slate-400" />
                      <span>Viewing {activeSource.data.length} actual index lines</span>
                    </div>
                  </div>

                  {/* Raw grid tables */}
                  <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                    <div className="overflow-x-auto max-h-[500px]">
                      <table className="w-full text-left font-sans text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200/60 font-sans font-semibold text-slate-500 text-[10px] uppercase tracking-wider">
                            {activeSource.columns.map((col) => (
                              <th key={col.name} className="px-5 py-3">
                                {col.name} <span className="font-mono text-[9px] font-medium opacity-65">({col.type})</span>
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-705">
                          {activeSource.data.slice(0, 100).map((row, idx) => (
                            <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                              {activeSource.columns.map((col) => {
                                const val = row[col.name];
                                return (
                                  <td key={col.name} className="px-5 py-3 truncate max-w-xs font-medium">
                                    {col.type === 'number' && typeof val === 'number'
                                      ? val.toLocaleString(undefined, { maximumFractionDigits: 2 })
                                      : String(val ?? '-')}
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="bg-slate-50 px-5 py-3 border-t border-slate-100 flex justify-between items-center text-[10px] text-slate-400 font-mono">
                      <span>Mapped preview: Cap first 100 lines on viewport to guarantee high-frequency rendering.</span>
                      <span>UTF-8 standard schema</span>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'pivot' && (
                <motion.div
                  key="pivot"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-6"
                >
                  <PivotExplorer activeSource={activeSource} />
                </motion.div>
              )}

              {activeTab === 'settings' && (
                <motion.div
                  key="settings"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-6 max-w-3xl"
                >
                  <div>
                    <h2 className="font-sans text-lg font-bold text-slate-900">System Configuration Settings</h2>
                    <p className="text-xs text-slate-500">Track pipeline connections, secret scopes, and general options.</p>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-6 shadow-sm">
                    <section className="space-y-2">
                      <h3 className="font-sans text-xs font-bold text-slate-850">Secret Credentials Panel</h3>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        To activate interactive AI dashboard suggestions, Gemini parses aggregated records using <strong>process.env.GEMINI_API_KEY</strong>. Change or configure actual keys on your hosting Settings Secrets panel directly.
                      </p>
                      
                      <div className="flex items-center gap-2 mt-2 bg-slate-50 p-3 rounded-lg border border-slate-200 text-slate-700">
                        <span className="material-symbols-outlined text-indigo-600">lock</span>
                        <div className="text-xs">
                          <p className="font-bold">GEMINI_API_KEY Indicator Status:</p>
                          <p className={`font-mono mt-0.5 ${process.env.GEMINI_API_KEY ? 'text-emerald-700 font-semibold' : 'text-rose-500 font-semibold'}`}>
                            {process.env.GEMINI_API_KEY ? 'Verified & Connected ✅' : 'Missing API Key (Offline Mock Sandbox Mode Active) ❌'}
                          </p>
                        </div>
                      </div>
                    </section>

                    <section className="border-t border-slate-100 pt-4 space-y-2">
                      <h3 className="font-sans text-xs font-bold text-slate-800">Workspace Info Metadata</h3>
                      <div className="grid grid-cols-2 gap-4 text-xs">
                        <div className="bg-slate-50/50 p-3 rounded-lg border border-slate-100">
                          <p className="text-slate-400 font-semibold text-[10px] uppercase font-mono">Service Container IP</p>
                          <p className="font-mono text-slate-700 font-bold mt-1">10.124.2.140 / Sandbox</p>
                        </div>
                        <div className="bg-slate-50/50 p-3 rounded-lg border border-slate-100">
                          <p className="text-slate-400 font-semibold text-[10px] uppercase font-mono">Local Server Time (UTC)</p>
                          <p className="font-mono text-slate-700 font-bold mt-1">2026-05-24T12:02:20Z</p>
                        </div>
                      </div>
                    </section>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

          </div>

          {/* Slide-over Side Drawer showing CFO Gemini Deep Analysis Insights */}
          <AnimatePresence>
            {explainWidget && (
              <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-white border-l border-slate-200 shadow-2xl flex flex-col h-full animate-in slide-in-from-right duration-300">
                
                {/* Drawer Header */}
                <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-indigo-600" />
                    <div>
                      <h3 className="font-sans text-sm font-bold text-slate-800">AI Reports Analyst</h3>
                      <p className="text-[10px] text-slate-400">Structured Gemini audit of raw widget details</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setExplainWidget(null)}
                    className="p-1.5 hover:bg-slate-100 text-slate-400 rounded-lg transition-colors"
                    aria-label="Close panel"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Drawer Content */}
                <div className="flex-1 overflow-y-auto p-6 space-y-6 animate-fade-in">
                  <div>
                    <span className="text-[9px] font-mono tracking-wider font-bold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded uppercase">
                      Target Card
                    </span>
                    <h4 className="font-sans text-xs font-bold text-slate-800 mt-1">{explainWidget.title}</h4>
                    <p className="text-[10px] text-slate-400 font-mono">Mapping: Y axis ({explainWidget.yKey}) via aggregate {explainWidget.aggregate}</p>
                  </div>

                  {explainLoading ? (
                    <div className="py-12 flex flex-col items-center justify-center text-center space-y-2">
                      <div className="w-9 h-9 border-4 border-[#dae2fd] border-t-[#003ec7] rounded-full animate-spin" />
                      <p className="font-sans text-xs font-bold text-[#131b2e] animate-pulse">Running Financial Audit...</p>
                      <p className="text-[10px] text-[#737688] max-w-[240px]">
                        Google Gemini is performing econometric assessments on the active metrics series.
                      </p>
                    </div>
                  ) : explainResult ? (
                    <div className="space-y-6 animate-in fade-in duration-300">
                      
                      {/* Executive paragraph summary */}
                      <div className="space-y-2 bg-[#f3f2ff] p-4 rounded-xl border border-[#c3c5d9]/60">
                        <h5 className="font-sans text-[11px] font-bold text-[#131b2e] flex items-center gap-1">
                          <FileText className="w-3.5 h-3.5 text-[#003ec7]" /> CFO Executive Summary
                        </h5>
                        <p className="text-[11px] text-[#434656] leading-relaxed whitespace-pre-line">
                          {explainResult.summary}
                        </p>
                      </div>

                      {/* Strategic observations bullet list */}
                      <div className="space-y-3">
                        <h5 className="font-sans text-[11px] font-bold text-[#131b2e] uppercase tracking-wider">
                          Key Statistical Alerts
                        </h5>
                        <ul className="space-y-2.5">
                          {explainResult.keyInsights.map((insight, idx) => (
                            <li key={idx} className="flex gap-2.5 text-[11px] text-[#434656] leading-relaxed">
                              <span className="w-5 h-5 bg-[#dae2fd] text-[#003ec7] font-bold border border-[#003ec7]/20 rounded flex items-center justify-center shrink-0">
                                {idx + 1}
                              </span>
                              <span>{insight}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Action items corporate recommendations */}
                      <div className="space-y-3 pt-4 border-t border-[#c3c5d9]/40">
                        <h5 className="font-sans text-[11px] font-bold text-[#131b2e] uppercase tracking-wider">
                          Strategic Action recommendations
                        </h5>
                        <ul className="space-y-2">
                          {explainResult.actionItems.map((item, idx) => (
                            <li key={idx} className="bg-[#ededfb] p-3 rounded-lg border border-[#c3c5d9]/40 text-[11px] text-[#131b2e] font-sans font-semibold">
                              🎯 {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  ) : null}
                </div>

                {/* Drawer Footer */}
                <div className="p-6 border-t border-[#c3c5d9] bg-[#fbf8ff]">
                  <button
                    onClick={() => setExplainWidget(null)}
                    className="w-full bg-[#565e74] hover:bg-[#3f465c] text-white text-xs font-bold py-2.5 rounded-xl cursor-pointer transition-colors"
                  >
                    Done
                  </button>
                </div>

              </div>
            )}
          </AnimatePresence>

        </main>
      </div>

      {/* Render Upload Modal */}
      {isUploadOpen && (
        <UploadModal
          onClose={() => setIsUploadOpen(false)}
          onUploadSuccess={handleUploadSuccess}
        />
      )}

      {/* Render Export Modal config selector */}
      {isExportOpen && (
        <ExportModal
          onClose={() => setIsExportOpen(false)}
          config={exportConfig}
          onSaveConfig={(updated) => {
            setExportConfig(updated);
            alert('Saved recurring email schedule configuration!');
          }}
          onExportTrigger={(format) => {
            alert(`Drafted completed ${format} Report of standard variables! Auto download in progress.`);
          }}
        />
      )}

    </div>
  );
}
