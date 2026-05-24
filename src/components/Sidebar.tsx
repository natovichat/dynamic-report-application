import React from 'react';
import { LayoutDashboard, Database, Sliders, HelpCircle, FileText, UploadCloud, Plus, Grid } from 'lucide-react';

interface SidebarProps {
  activeTab: 'dashboards' | 'library' | 'explorer' | 'pivot' | 'settings';
  setActiveTab: (tab: 'dashboards' | 'library' | 'explorer' | 'pivot' | 'settings') => void;
  onNewAnalysis: () => void;
  onUploadCustom: () => void;
}

export default function Sidebar({ activeTab, setActiveTab, onNewAnalysis, onUploadCustom }: SidebarProps) {
  return (
    <aside className="fixed left-0 top-16 h-[calc(100vh-64px)] w-70 bg-white border-r border-slate-200 flex flex-col py-6 px-4 z-30">
      <div className="mb-6 px-2">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-indigo-600 flex items-center justify-center">
            <span className="material-symbols-outlined text-white text-xl">insights</span>
          </div>
          <div>
            <p className="font-sans text-sm font-bold text-slate-900 leading-tight">B2B Analytics</p>
            <p className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Enterprise Insight</p>
          </div>
        </div>
      </div>

      <div className="mb-6">
        <button
          onClick={onNewAnalysis}
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-sans text-xs font-bold py-3 px-4 rounded-xl flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Quick Smart Analysis
        </button>
      </div>

      <nav className="flex-1 flex flex-col gap-1.5">
        <button
          onClick={() => setActiveTab('dashboards')}
          className={`flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
            activeTab === 'dashboards'
              ? 'bg-indigo-50 text-indigo-700'
              : 'text-slate-600 hover:bg-slate-50 hover:text-indigo-600'
          }`}
        >
          <LayoutDashboard className="w-4 h-4" />
          <span>Dashboards Builder</span>
        </button>

        <button
          onClick={() => setActiveTab('library')}
          className={`flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
            activeTab === 'library'
              ? 'bg-indigo-50 text-indigo-700'
              : 'text-slate-600 hover:bg-slate-50 hover:text-indigo-600'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Metric Connectors</span>
        </button>

        <button
          onClick={() => setActiveTab('explorer')}
          className={`flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
            activeTab === 'explorer'
              ? 'bg-indigo-50 text-indigo-700'
              : 'text-slate-600 hover:bg-slate-50 hover:text-indigo-600'
          }`}
        >
          <Database className="w-4 h-4" />
          <span>Raw Data Explorer</span>
        </button>

        <button
          onClick={() => setActiveTab('pivot')}
          className={`flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
            activeTab === 'pivot'
              ? 'bg-indigo-50 text-indigo-700'
              : 'text-slate-600 hover:bg-slate-50 hover:text-indigo-600'
          }`}
        >
          <Grid className="w-4 h-4" />
          <span>Pivot Explorer</span>
        </button>

        <button
          onClick={() => setActiveTab('settings')}
          className={`flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
            activeTab === 'settings'
              ? 'bg-indigo-50 text-indigo-700'
              : 'text-slate-600 hover:bg-slate-50 hover:text-indigo-600'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>General Settings</span>
        </button>
      </nav>

      <div className="pt-4 border-t border-slate-200">
        <button
          onClick={onUploadCustom}
          className="w-full flex items-center justify-center gap-2 border border-dashed border-indigo-600 text-indigo-600 hover:bg-indigo-50/50 font-sans text-xs font-semibold py-2.5 rounded-xl cursor-pointer transition-all mb-4"
        >
          <UploadCloud className="w-4 h-4" />
          Upload Custom DB
        </button>

        <div className="space-y-1">
          <a
            href="https://ai.studio/build"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-3 px-4 py-2 text-xs text-slate-500 hover:text-indigo-600"
          >
            <HelpCircle className="w-4 h-4" />
            <span>AI Build Support</span>
          </a>
        </div>
      </div>
    </aside>
  );
}
