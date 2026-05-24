import React, { useState, useRef } from 'react';
import { X, UploadCloud, AlertCircle, Sparkles, Check } from 'lucide-react';
import { ColumnMetadata } from '../types';

interface UploadModalProps {
  onClose: () => void;
  onUploadSuccess: (name: string, columns: ColumnMetadata[], data: any[], suggestedWidgets: any[]) => void;
}

export default function UploadModal({ onClose, onUploadSuccess }: UploadModalProps) {
  const [dragActive, setDragActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const parseFileAndAnalyze = async (file: File) => {
    setLoading(true);
    setError(null);
    try {
      const text = await file.text();
      let data: any[] = [];
      let columns: ColumnMetadata[] = [];

      if (file.name.endsWith('.json')) {
        const parsed = JSON.parse(text);
        data = Array.isArray(parsed) ? parsed : [parsed];
      } else if (file.name.endsWith('.csv')) {
        // Simple client CSV parser
        const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
        if (lines.length < 2) {
          throw new Error('CSV file should contain at least a header and one row.');
        }
        
        // Handle quote-escaped commas (rudimentary but effective tracker)
        const parseCSVLine = (line: string) => {
          const result: string[] = [];
          let current = '';
          let inQuotes = false;
          for (let i = 0; i < line.length; i++) {
            const char = line[i];
            if (char === '"') {
              inQuotes = !inQuotes;
            } else if (char === ',' && !inQuotes) {
              result.push(current.trim());
              current = '';
            } else {
              current += char;
            }
          }
          result.push(current.trim());
          return result;
        };

        const headers = parseCSVLine(lines[0]);
        data = lines.slice(1).map((line) => {
          const vals = parseCSVLine(line);
          const obj: Record<string, any> = {};
          headers.forEach((h, idx) => {
            const cleanHeader = h.replace(/^"|"$/g, '');
            let rawVal = vals[idx]?.replace(/^"|"$/g, '') ?? '';
            
            // Auto convert numeric strings
            if (rawVal !== '' && !isNaN(Number(rawVal))) {
              obj[cleanHeader] = Number(rawVal);
            } else {
              obj[cleanHeader] = rawVal;
            }
          });
          return obj;
        });
      } else {
        throw new Error('Unsupported format. Please upload .csv or .json datasets.');
      }

      if (data.length === 0) {
        throw new Error('The parsed dataset contains empty rows.');
      }

      // Infer schemas
      const firstRow = data[0];
      columns = Object.keys(firstRow).map((key) => {
        const value = firstRow[key];
        let detectedType: 'number' | 'string' | 'date' | 'boolean' = 'string';

        if (typeof value === 'number') {
          detectedType = 'number';
        } else if (typeof value === 'boolean') {
          detectedType = 'boolean';
        } else if (typeof value === 'string') {
          // Check standard date configurations
          const isDateStr = !isNaN(Date.parse(value)) && (value.includes('-') || value.includes('/') || value.length > 8);
          if (isDateStr) {
            detectedType = 'date';
          }
        }

        return {
          name: key,
          type: detectedType,
          isMetric: detectedType === 'number',
          isDimension: detectedType !== 'number',
          description: `User uploaded metric ${key}`
        };
      });

      // Call AI schema analyzer endpoint
      const response = await fetch('/api/gemini/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          columns,
          sampleData: data.slice(0, 10),
          name: file.name.replace(/\.[^/.]+$/, "")
        })
      });

      if (!response.ok) {
        throw new Error(`Server failed schemas: ${response.statusText}`);
      }

      const result = await response.json();
      
      onUploadSuccess(
        file.name.replace(/\.[^/.]+$/, ""),
        columns,
        data,
        result.suggestedWidgets || []
      );
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Parsing error. Verify that columns are well formed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      parseFileAndAnalyze(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      parseFileAndAnalyze(e.target.files[0]);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Background Mask */}
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity" onClick={onClose} />

      {/* Main Panel */}
      <div className="relative bg-white w-full max-w-lg rounded-xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col z-50 animate-in zoom-in-95 duration-200">
        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-white">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-indigo-50 rounded-lg flex items-center justify-center text-indigo-700">
              <UploadCloud className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-sans text-sm font-bold text-slate-800">Upload Dataset</h3>
              <p className="text-[11px] text-slate-400">Integrate custom CSV/JSON files</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 px-1.5 hover:bg-slate-100 rounded-lg text-slate-400" aria-label="Close dialog">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {error && (
            <div className="bg-red-50 text-red-700 text-xs p-3.5 rounded-lg flex items-start gap-2 border border-red-100">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-colors ${
              dragActive ? 'border-indigo-500 bg-indigo-50/20' : 'border-slate-300 hover:border-indigo-500 hover:bg-slate-50/50'
            }`}
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".csv,.json"
              className="hidden"
            />
            <UploadCloud className="w-10 h-10 text-indigo-600 mb-2" />
            <p className="font-semibold text-xs text-slate-700">Drag &amp; Drop or Upload file</p>
            <p className="text-[11px] text-slate-400 mt-1">Accepts raw CSV sheets or structured JSON arrays</p>
            <span className="mt-4 px-3 py-1 bg-indigo-50 text-indigo-700 text-[10px] font-bold rounded-full uppercase tracking-wider">
              Standard UTF-8
            </span>
          </div>

          <div className="bg-indigo-50/20 border border-indigo-100 p-4 rounded-xl space-y-2">
            <h4 className="font-sans text-[11px] font-bold text-slate-805 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" /> 
              How AI Schema Analyzer works
            </h4>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              When a custom sheet is provided, the browser extracts headers and types. The backend then presents sample logs to the <strong>Google Gemini API</strong> to automatically forecast the best commercial charts to build!
            </p>
          </div>
        </div>

        {loading && (
          <div className="absolute inset-0 bg-white/95 flex flex-col items-center justify-center p-6 z-55">
            <div className="relative w-12 h-12 flex items-center justify-center mb-4">
              <div className="absolute inset-0 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin" />
              <Sparkles className="w-5 h-5 text-indigo-600 animate-pulse" />
            </div>
            <p className="font-sans text-xs font-bold text-slate-800 animate-pulse">Running AI Analytical Schema Inference...</p>
            <p className="text-[11px] text-slate-400 mt-1 max-w-[280px] text-center">
              Gemini is auditing column ranges to suggest professional reporting layouts.
            </p>
          </div>
        )}

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold font-sans text-slate-500 hover:bg-slate-200/50 rounded-lg transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold font-sans rounded-lg transition-colors cursor-pointer shadow-sm"
          >
            Browse Files
          </button>
        </div>
      </div>
    </div>
  );
}
