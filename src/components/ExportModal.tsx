import React, { useState } from 'react';
import { X, Mail, Link, ChevronRight, Download, CalendarClock, Users, Check } from 'lucide-react';
import { ExportConfig } from '../types';

interface ExportModalProps {
  onClose: () => void;
  config: ExportConfig;
  onSaveConfig: (updated: ExportConfig) => void;
  onExportTrigger: (format: 'PDF' | 'CSV' | 'Excel') => void;
}

export default function ExportModal({ onClose, config, onSaveConfig, onExportTrigger }: ExportModalProps) {
  const [activeFormat, setActiveFormat] = useState<'PDF' | 'CSV' | 'Excel'>(config.format);
  const [scheduleEnabled, setScheduleEnabled] = useState(config.scheduleEnabled);
  const [frequency, setFrequency] = useState<'Daily' | 'Weekly' | 'Monthly'>(config.frequency);
  const [time, setTime] = useState(config.time);
  
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState<'Viewer' | 'Editor' | 'Viewer'>('Viewer');
  const [recipients, setRecipients] = useState(config.recipients);
  const [inviteSuccess, setInviteSuccess] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportDone, setExportDone] = useState(false);

  const handleAddRecipient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail || !newEmail.includes('@')) return;
    const name = newEmail.split('@')[0];
    const cleanName = name.charAt(0).toUpperCase() + name.slice(1);
    
    setRecipients([
      ...recipients,
      { name: cleanName, email: newEmail, role: newRole as any }
    ]);
    setNewEmail('');
    setInviteSuccess(true);
    setTimeout(() => setInviteSuccess(false), 2000);
  };

  const handleRemoveRecipient = (idx: number) => {
    setRecipients(recipients.filter((_, i) => i !== idx));
  };

  const handleSave = () => {
    onSaveConfig({
      format: activeFormat,
      scheduleEnabled,
      frequency,
      time,
      recipients
    });
    onClose();
  };

  const handleLiveExport = () => {
    setExporting(true);
    setTimeout(() => {
      setExporting(false);
      setExportDone(true);
      onExportTrigger(activeFormat);
      setTimeout(() => {
        setExportDone(false);
        onClose();
      }, 1500);
    }, 1800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Background Mask */}
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity" onClick={onClose} />

      <div className="relative bg-white w-full max-w-2xl rounded-xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh] z-50 animate-in zoom-in-95 duration-200">
        
        {/* Modal Header */}
        <div className="px-6 py-5 border-b border-slate-100 flex justify-between items-center bg-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-50 rounded-lg flex items-center justify-center text-indigo-700">
              <span className="material-symbols-outlined font-semibold text-lg">ios_share</span>
            </div>
            <div>
              <h2 className="font-sans text-sm font-bold text-slate-805">Share &amp; Export Report</h2>
              <p className="text-[11px] text-slate-400">Configure formats, team boundaries, and scheduled deliveries.</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 px-1.5 hover:bg-slate-100 rounded-lg text-slate-400 cursor-pointer" aria-label="Close modal">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="overflow-y-auto px-6 py-6 space-y-6">
          
          {/* Section: Export format */}
          <section>
            <h3 className="font-sans text-[10px] font-bold text-slate-405 font-mono uppercase tracking-wider mb-3 flex items-center gap-2">
              <Download className="w-3.5 h-3.5" /> Export Format
            </h3>
            <div className="grid grid-cols-3 gap-4">
              {(['PDF', 'CSV', 'Excel'] as const).map((format) => (
                <button
                  key={format}
                  onClick={() => setActiveFormat(format)}
                  className={`flex flex-col items-center justify-center p-4 rounded-xl border transition-all cursor-pointer ${
                    activeFormat === format
                      ? 'border-indigo-600 bg-indigo-50/20 text-indigo-700 ring-1 ring-indigo-500'
                      : 'border-slate-200 hover:border-indigo-500 hover:bg-slate-50/50 text-slate-400 bg-white'
                  }`}
                >
                  <span className="material-symbols-outlined text-3xl mb-1">
                    {format === 'PDF' ? 'picture_as_pdf' : format === 'CSV' ? 'csv' : 'description'}
                  </span>
                  <span className="text-xs font-bold">{format}</span>
                </button>
              ))}
            </div>
          </section>

          {/* Section: Schedule Export */}
          <section className="bg-slate-50 p-4 rounded-xl border border-slate-200/50">
            <div className="flex items-center justify-between">
              <div className="flex items-start gap-3">
                <CalendarClock className="w-5 h-5 text-indigo-600 mt-0.5 shrink-0" />
                <div>
                  <h3 className="text-xs font-bold text-slate-800">Schedule Recurring Export</h3>
                  <p className="text-[11px] text-slate-400">Auto-deliver updated analytics files quietly via email</p>
                </div>
              </div>

              {/* Toggle switch */}
              <button
                onClick={() => setScheduleEnabled(!scheduleEnabled)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none ${
                  scheduleEnabled ? 'bg-indigo-600' : 'bg-slate-200'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                    scheduleEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {scheduleEnabled && (
              <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t border-slate-200/45 animate-in fade-in slide-in-from-top-2 duration-250">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 font-mono">Delivery Frequency</label>
                  <select
                    value={frequency}
                    onChange={(e) => setFrequency(e.target.value as any)}
                    className="w-full bg-white border border-slate-200 rounded-lg p-2 font-sans text-xs text-slate-755 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="Daily">Daily Summary</option>
                    <option value="Weekly">Weekly Summary</option>
                    <option value="Monthly">Monthly Summary</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 font-mono">Preferred Time (EST)</label>
                  <input
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg p-2 font-sans text-xs text-slate-755 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>
            )}
          </section>

          {/* Section: Share with Team */}
          <section>
            <h3 className="font-sans text-[10px] font-bold text-slate-405 font-mono uppercase tracking-wider mb-3 flex items-center gap-2">
              <Users className="w-3.5 h-3.5" /> Share with Team
            </h3>
            <form onSubmit={handleAddRecipient} className="flex gap-2">
              <div className="flex-1 relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-xs font-sans text-slate-700 h-10 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <div className="w-28 h-10">
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as any)}
                  className="w-full h-full bg-white border border-slate-200 rounded-lg px-2 text-xs text-slate-705 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="Viewer">Viewer</option>
                  <option value="Editor">Editor</option>
                </select>
              </div>
              <button
                type="submit"
                className="bg-slate-600 hover:bg-slate-700 text-white px-4 h-10 rounded-lg text-xs font-semibold cursor-pointer transition-colors active:scale-95"
              >
                Add
              </button>
            </form>

            {/* Team List */}
            <div className="mt-4 space-y-1 bg-slate-50 p-2 rounded-xl border border-slate-200/60 max-h-40 overflow-y-auto">
              {recipients.map((recipient, i) => (
                <div key={i} className="flex items-center justify-between p-2 hover:bg-white rounded-lg transition-colors">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-indigo-50 text-indigo-700 font-bold text-[10px] flex items-center justify-center">
                      {recipient.name[0]}
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-700">{recipient.name} {recipient.role === 'Owner' && '(You)'}</p>
                      <p className="text-[10px] text-slate-405">{recipient.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] uppercase font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200/40">
                      {recipient.role}
                    </span>
                    {recipient.role !== 'Owner' && (
                      <button
                        onClick={() => handleRemoveRecipient(i)}
                        className="p-1 hover:text-rose-500 text-slate-400 transition-colors"
                        title="Remove permissions"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
          <button
            onClick={() => {
              navigator.clipboard?.writeText(window.location.href);
              console.log('Copied link parameters to clipboard!');
            }}
            className="flex items-center gap-1 text-xs font-bold text-indigo-650 hover:text-indigo-800 transition-colors cursor-pointer"
          >
            <Link className="w-4 h-4" />
            <span>Copy Link</span>
          </button>
          
          <div className="flex gap-3">
            <button
              onClick={handleSave}
              className="px-4 py-2.5 bg-slate-600 hover:bg-slate-700 text-white text-xs font-bold rounded-lg cursor-pointer transition-colors"
            >
              Save Schedule
            </button>
            <button
              onClick={handleLiveExport}
              disabled={exporting || exportDone}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 active:scale-[0.98] cursor-pointer disabled:opacity-50 shadow-sm"
            >
              {exporting ? 'Exporting...' : exportDone ? 'Completed ✅' : `Export Now`}
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
