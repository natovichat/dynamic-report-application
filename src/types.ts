export type ChartType = 'bar' | 'line' | 'area' | 'pie' | 'scatter';

export interface ColumnMetadata {
  name: string;
  type: 'number' | 'string' | 'date' | 'boolean';
  isMetric: boolean;
  isDimension: boolean;
  description?: string;
}

export interface DataSource {
  id: string;
  name: string;
  icon: string;
  category: string;
  sourceType: string;
  description: string;
  status: 'Connected' | 'Unconnected';
  columns: ColumnMetadata[];
  data: Record<string, any>[];
}

export interface ChartWidget {
  id: string;
  title: string;
  subtitle?: string;
  type: ChartType;
  xKey: string;
  yKey: string;
  seriesKey?: string; // Optional third dimension (stack or group)
  colorScheme: 'primary' | 'secondary' | 'tertiary' | 'emerald' | 'error' | 'warm';
  aggregate: 'sum' | 'avg' | 'count' | 'none';
  gridSpan: 'full' | 'half' | 'third' | 'two-thirds';
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
  suggestedWidget?: Omit<ChartWidget, 'id' | 'gridSpan'>;
}

export interface ExportConfig {
  format: 'PDF' | 'CSV' | 'Excel';
  scheduleEnabled: boolean;
  frequency: 'Daily' | 'Weekly' | 'Monthly';
  time: string;
  recipients: { name: string; email: string; role: 'Owner' | 'Editor' | 'Viewer' }[];
}
