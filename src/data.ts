import { DataSource, ChartWidget, ExportConfig } from './types';

// Helper to generate date ranges
export function generateDateRange(days: number): string[] {
  const dates: string[] = [];
  const start = new Date(2026, 4, 24 - days); // 24th May 2026 is current time
  for (let i = 0; i <= days; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    dates.push(d.toISOString().split('T')[0]);
  }
  return dates;
}

const dates30 = generateDateRange(30);

// Google Analytics 4 Dataset
const generateGA4Data = () => {
  const regions = ['North America', 'EMEA', 'Asia Pacific'];
  const devices = ['Desktop', 'Mobile', 'Tablet'];
  const data: Record<string, any>[] = [];
  
  dates30.forEach((date) => {
    regions.forEach((region) => {
      devices.forEach((device) => {
        // Build slightly realistic trend
        let multiplier = 1.0;
        if (region === 'North America') multiplier = 1.6;
        if (region === 'Asia Pacific') multiplier = 0.8;
        if (device === 'Mobile') multiplier *= 1.2;

        const baseSessions = Math.floor((Math.sin(data.length * 0.1) * 200 + 1000) * multiplier);
        const sessions = Math.max(100, baseSessions);
        const bounceRate = parseFloat((40 + Math.sin(data.length * 0.05) * 15 + Math.random() * 5).toFixed(2));
        const avgSessionDuration = Math.floor(120 + Math.sin(data.length * 0.08) * 45 + Math.random() * 10);
        const conversionRate = parseFloat((2.5 + Math.cos(data.length * 0.12) * 1.5 + Math.random() * 0.5).toFixed(2));

        data.push({
          Date: date,
          Region: region,
          Device: device,
          Sessions: sessions,
          BounceRate: bounceRate,
          AvgSessionDuration: avgSessionDuration,
          ConversionRate: conversionRate,
        });
      });
    });
  });
  return data;
};

// Salesforce CRM Dataset
const generateSalesforceData = () => {
  const agents = ['Alex Chen', 'Sarah Jenkins', 'Michael Ross', 'Emily Wong'];
  const stages = ['Qualification', 'Discovery', 'Proposal/Quote', 'Negotiation', 'Closed Won', 'Closed Lost'];
  const segments = ['Enterprise', 'Mid-market', 'Growth SMB'];
  const data: Record<string, any>[] = [];

  // Generate individual pipeline opportunities
  agents.forEach((agent) => {
    stages.forEach((stage) => {
      segments.forEach((segment) => {
        let prob = 10;
        if (stage === 'Proposal/Quote') prob = 50;
        if (stage === 'Negotiation') prob = 75;
        if (stage === 'Closed Won') prob = 100;
        if (stage === 'Closed Lost') prob = 0;

        let baseVal = 120000;
        if (segment === 'Enterprise') baseVal = 500000;
        if (segment === 'Growth SMB') baseVal = 35000;

        const pipelineValue = Math.floor((baseVal * (Math.random() + 0.5)) * (prob / 100 + 0.1));
        const deals = Math.floor(Math.random() * 5) + 1;
        const daysInStage = Math.floor(10 + Math.random() * 30 + (stage === 'Negotiation' ? 20 : 0));

        data.push({
          DealOwner: agent,
          Stage: stage,
          AccountSegment: segment,
          PipelineValue: pipelineValue,
          DealCount: deals,
          DaysInStage: daysInStage,
          WinProbability: prob,
        });
      });
    });
  });
  return data;
};

// Shopify Store Dataset
const generateShopifyData = () => {
  const products = ['Smart Wearables', 'Eco Apparel', 'Tech Accessories', 'Smart Home Essentials'];
  const customerTypes = ['New Customer', 'Returning Customer'];
  const data: Record<string, any>[] = [];

  dates30.forEach((date) => {
    products.forEach((product) => {
      customerTypes.forEach((customerType) => {
        let baseRev = 1500;
        if (product === 'Smart Wearables') baseRev = 6000;
        if (product === 'Eco Apparel') baseRev = 3500;
        if (customerType === 'Returning Customer') baseRev *= 0.8;

        const dayOfWeek = new Date(date).getDay();
        const weekendBoost = (dayOfWeek === 0 || dayOfWeek === 6) ? 1.3 : 0.95;

        const grossRevenue = Math.floor((baseRev * (1 + Math.sin(dates30.indexOf(date) * 0.2) * 0.3) * weekendBoost) * (Math.random() * 0.3 + 0.85));
        const orderCount = Math.floor(grossRevenue / (90 + Math.random() * 40));
        const avgOrderValue = orderCount > 0 ? parseFloat((grossRevenue / orderCount).toFixed(2)) : 0;
        const returnRate = parseFloat((2.1 + Math.cos(dates30.indexOf(date) * 0.15) * 1.2 + Math.random() * 0.8).toFixed(2));

        data.push({
          OrderDate: date,
          ProductGroup: product,
          CustomerType: customerType,
          GrossRevenue: grossRevenue,
          OrderCount: Math.max(1, orderCount),
          AvgOrderValue: avgOrderValue,
          ReturnRate: Math.max(0.1, returnRate),
        });
      });
    });
  });
  return data;
};

// Snowflake Analytics Warehouse Dataset
const generateSnowflakeData = () => {
  const warehouses = ['XS_Compute_Analytics', 'S_Compute_ELT', 'M_Compute_Heavy_Spark', 'L_Compute_ML_Training'];
  const queryTypes = ['SELECT_Aggregation', 'ELT_Upsert', 'AdHoc_Report', 'Schema_DML'];
  const data: Record<string, any>[] = [];

  dates30.slice(10).forEach((date) => {
    warehouses.forEach((warehouse) => {
      queryTypes.forEach((queryType) => {
        let costFactor = 1.0;
        if (warehouse === 'L_Compute_ML_Training') costFactor = 4.0;
        if (warehouse === 'M_Compute_Heavy_Spark') costFactor = 2.0;
        if (queryType === 'ELT_Upsert') costFactor *= 1.5;

        const queryCount = Math.floor((300 + Math.random() * 1200) * (5 - costFactor));
        const creditConsumed = parseFloat((costFactor * (queryCount / 1000) * (0.8 + Math.random() * 0.4)).toFixed(3));
        const avgExecutionTimeMs = Math.floor((450 * costFactor) + Math.random() * 150);

        data.push({
          ServiceDate: date,
          WarehouseSize: warehouse.split('_')[0],
          QueryType: queryType,
          CreditConsumed: creditConsumed,
          QueryCount: queryCount,
          AvgExecutionTimeMs: avgExecutionTimeMs,
        });
      });
    });
  });
  return data;
};

// Available Mock Data Sources
export const MOCK_DATA_SOURCES: DataSource[] = [
  {
    id: 'ga4',
    name: 'Google Analytics 4',
    icon: 'trending_up',
    category: 'Finance',
    sourceType: 'Web & App Analytics',
    description: 'Track real-time digital marketing KPIs, bounce rates, sessions, conversion funnels, and regional web engagement.',
    status: 'Connected',
    columns: [
      { name: 'Date', type: 'date', isMetric: false, isDimension: true, description: 'Calendar date' },
      { name: 'Region', type: 'string', isMetric: false, isDimension: true, description: 'Geographic market segment' },
      { name: 'Device', type: 'string', isMetric: false, isDimension: true, description: 'User client device grouping' },
      { name: 'Sessions', type: 'number', isMetric: true, isDimension: false, description: 'Sum total of interactions of active users' },
      { name: 'BounceRate', type: 'number', isMetric: true, isDimension: false, description: 'Rate of zero-interaction singular visits' },
      { name: 'AvgSessionDuration', type: 'number', isMetric: true, isDimension: false, description: 'Average active interaction duration in seconds' },
      { name: 'ConversionRate', type: 'number', isMetric: true, isDimension: false, description: 'Successful funnel completion percentage' },
    ],
    data: generateGA4Data(),
  },
  {
    id: 'salesforce',
    name: 'Salesforce CRM',
    icon: 'cloud_done',
    category: 'Marketing',
    sourceType: 'Enterprise Pipeline',
    description: 'B2B Client records, dynamic opportunity lists, active sales stages, average durations, and closed win ratios.',
    status: 'Connected',
    columns: [
      { name: 'DealOwner', type: 'string', isMetric: false, isDimension: true, description: 'Primary Account Executive assigned' },
      { name: 'Stage', type: 'string', isMetric: false, isDimension: true, description: 'Active spot in client acquisition flow' },
      { name: 'AccountSegment', type: 'string', isMetric: false, isDimension: true, description: 'Company target tier' },
      { name: 'PipelineValue', type: 'number', isMetric: true, isDimension: false, description: 'Aggregated financial pipeline volume' },
      { name: 'DealCount', type: 'number', isMetric: true, isDimension: false, description: 'Quantity of discrete sales opportunities' },
      { name: 'DaysInStage', type: 'number', isMetric: true, isDimension: false, description: 'Active age in current sales stage status' },
      { name: 'WinProbability', type: 'number', isMetric: true, isDimension: false, description: 'Estimated close completion chance' },
    ],
    data: generateSalesforceData(),
  },
  {
    id: 'shopify',
    name: 'Shopify Store',
    icon: 'shopping_bag',
    category: 'Product',
    sourceType: 'E-commerce API',
    description: 'Active physical store transactions, shopping logs, gross product categories, return statistics, and order sizes.',
    status: 'Connected',
    columns: [
      { name: 'OrderDate', type: 'date', isMetric: false, isDimension: true, description: 'Checkout date' },
      { name: 'ProductGroup', type: 'string', isMetric: false, isDimension: true, description: 'Core product theme grouping' },
      { name: 'CustomerType', type: 'string', isMetric: false, isDimension: true, description: 'Retention cohort membership context' },
      { name: 'GrossRevenue', type: 'number', isMetric: true, isDimension: false, description: 'Standard sales sum before taxes/discounts' },
      { name: 'OrderCount', type: 'number', isMetric: true, isDimension: false, description: 'Direct sales invoice volume' },
      { name: 'AvgOrderValue', type: 'number', isMetric: true, isDimension: false, description: 'Mathematical mean cart size value value' },
      { name: 'ReturnRate', type: 'number', isMetric: true, isDimension: false, description: 'Percentage of orders requesting return refunds' },
    ],
    data: generateShopifyData(),
  },
  {
    id: 'snowflake',
    name: 'Snowflake Warehouse',
    icon: 'database',
    category: 'Finance',
    sourceType: 'Cloud SQL Cluster',
    description: 'Raw query logs, machine learning operations logs, compute size scales, and cloud storage billing records.',
    status: 'Connected',
    columns: [
      { name: 'ServiceDate', type: 'date', isMetric: false, isDimension: true, description: 'Service timestamp date' },
      { name: 'WarehouseSize', type: 'string', isMetric: false, isDimension: true, description: 'Infrastructure size tier specification' },
      { name: 'QueryType', type: 'string', isMetric: false, isDimension: true, description: 'Execution intent pattern category' },
      { name: 'CreditConsumed', type: 'number', isMetric: true, isDimension: false, description: 'Snowflake billing dynamic credits used' },
      { name: 'QueryCount', type: 'number', isMetric: true, isDimension: false, description: 'Raw statement queries run' },
      { name: 'AvgExecutionTimeMs', type: 'number', isMetric: true, isDimension: false, description: 'Compute performance turnaround in milliseconds' },
    ],
    data: generateSnowflakeData(),
  }
];

// Pre-packaged Standard Widgets
export const DEFAULT_WIDGETS: Record<string, ChartWidget[]> = {
  ga4: [
    {
      id: 'g-w1',
      title: 'Session Trends over Time',
      subtitle: 'Periodic user sessions with standard line trends',
      type: 'area',
      xKey: 'Date',
      yKey: 'Sessions',
      colorScheme: 'primary',
      aggregate: 'sum',
      gridSpan: 'full',
    },
    {
      id: 'g-w2',
      title: 'Funnel Conversion Rate by Region',
      subtitle: 'Efficiency indicators compared per geography',
      type: 'bar',
      xKey: 'Region',
      yKey: 'ConversionRate',
      seriesKey: 'Device',
      colorScheme: 'emerald',
      aggregate: 'avg',
      gridSpan: 'half',
    },
    {
      id: 'g-w3',
      title: 'Client Device Engagement Share',
      subtitle: 'Session volume breakdowns on various dimensions',
      type: 'pie',
      xKey: 'Device',
      yKey: 'Sessions',
      colorScheme: 'secondary',
      aggregate: 'sum',
      gridSpan: 'half',
    }
  ],
  salesforce: [
    {
      id: 'sf-w1',
      title: 'Current Pipeline Value per Agency AE',
      subtitle: 'Direct comparison of dynamic accounts pipeline volumes',
      type: 'bar',
      xKey: 'DealOwner',
      yKey: 'PipelineValue',
      seriesKey: 'AccountSegment',
      colorScheme: 'primary',
      aggregate: 'sum',
      gridSpan: 'full',
    },
    {
      id: 'sf-w2',
      title: 'Days Stuck In Current Sales Stage',
      subtitle: 'Identifying high-friction deal status points',
      type: 'area',
      xKey: 'Stage',
      yKey: 'DaysInStage',
      colorScheme: 'warm',
      aggregate: 'avg',
      gridSpan: 'half',
    },
    {
      id: 'sf-w3',
      title: 'Aggregate Live Opportunity Deals Count',
      subtitle: 'Sum deals volume across active AE accounts',
      type: 'pie',
      xKey: 'DealOwner',
      yKey: 'DealCount',
      colorScheme: 'tertiary',
      aggregate: 'sum',
      gridSpan: 'half',
    }
  ],
  shopify: [
    {
      id: 'sh-w1',
      title: 'Gross Checkout Sales over Time',
      subtitle: 'E-commerce operational velocities over 30 days',
      type: 'area',
      xKey: 'OrderDate',
      yKey: 'GrossRevenue',
      colorScheme: 'emerald',
      aggregate: 'sum',
      gridSpan: 'full',
    },
    {
      id: 'sh-w2',
      title: 'Cart Retentions & Return Rate per Product Group',
      subtitle: 'Tracking product return behaviors against checkouts',
      type: 'bar',
      xKey: 'ProductGroup',
      yKey: 'ReturnRate',
      colorScheme: 'error',
      aggregate: 'avg',
      gridSpan: 'half',
    },
    {
      id: 'sh-w3',
      title: 'Order Volume broken down by Products',
      subtitle: 'Total quantities of completed store cart checkouts',
      type: 'pie',
      xKey: 'ProductGroup',
      yKey: 'OrderCount',
      colorScheme: 'secondary',
      aggregate: 'sum',
      gridSpan: 'half',
    }
  ],
  snowflake: [
    {
      id: 'sn-w1',
      title: 'Daily Data Credits Consumed',
      subtitle: 'Analytical database billing credits used over timeseries',
      type: 'line',
      xKey: 'ServiceDate',
      yKey: 'CreditConsumed',
      colorScheme: 'primary',
      aggregate: 'sum',
      gridSpan: 'full',
    },
    {
      id: 'sn-w2',
      title: 'Average Performance Turnaround per Query Mode',
      subtitle: 'Aggregated compute duration speeds in ms context',
      type: 'bar',
      xKey: 'QueryType',
      yKey: 'AvgExecutionTimeMs',
      colorScheme: 'tertiary',
      aggregate: 'avg',
      gridSpan: 'half',
    },
    {
      id: 'sn-w3',
      title: 'Gross Warehouse Compute Sizes Query Breakdowns',
      subtitle: 'Sum of queries dispatched to specific size clusters',
      type: 'pie',
      xKey: 'WarehouseSize',
      yKey: 'QueryCount',
      colorScheme: 'secondary',
      aggregate: 'sum',
      gridSpan: 'half',
    }
  ]
};

// Default Export Configurations
export const DEFAULT_EXPORT_CONFIG: ExportConfig = {
  format: 'PDF',
  scheduleEnabled: false,
  frequency: 'Weekly',
  time: '09:00',
  recipients: [
    { name: 'David Chen', email: 'david@analytics-engine.io', role: 'Owner' },
    { name: 'Sarah Jenkins', email: 's.jenkins@enterprise-ins.com', role: 'Editor' }
  ]
};
