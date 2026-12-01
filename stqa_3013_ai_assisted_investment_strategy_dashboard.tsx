import React, { useState, useMemo } from 'react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  ComposedChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
  Cell,
} from 'recharts';
import {
  TrendingUp,
  TrendingDown,
  Activity,
  BarChart2,
  PieChart,
  Sliders,
  Database,
  Cpu,
  User,
  Shield,
  Award,
  ArrowUpDown,
  Info,
  AlertTriangle,
  Calendar,
  Users,
  Grid,
  Terminal,
  CheckCircle2,
  FileSpreadsheet,
  Search,
  Layers,
  BookOpen,
  LineChart as LineChartIcon,
} from 'lucide-react';

// ============================================================================
// 1. EXACT METADATA, CONSOLE LOGS & DATA TABLES FROM COLAB NOTEBOOK (PAGES 1–101)
// ============================================================================

const PROJECT_METADATA = {
  title: 'STQA 3013: AI-Assisted Investment Strategy Framework',
  subtitle:
    'Complete Interactive Mirror of Google Colab Notebook Outputs — Every Console Log, Verification Printout, Summary Table, Pivot Matrix & Matplotlib/Seaborn Chart (Pages 1–101)',
  driveUrl: 'https://drive.google.com/drive/folders/19XF77jbiXZZj82cUuRwKCNtlxy3MSdGf?usp=sharing',
  team: [
    { rank: 1, name: 'Tan Ker Yee', id: 'A211234' },
    { rank: 2, name: 'Lim Weng Yan', id: 'A212533' },
    { rank: 3, name: 'Lim Xing Yee', id: 'A211624' },
    { rank: 4, name: 'Heng Qiao Yan', id: 'A211267' },
    { rank: 5, name: 'Chin Yi Bei', id: 'A210148' },
  ],
  constants: {
    INITIAL_CAPITAL: 10000,
    RISK_FREE_RATE: 0.03,
    TRANSACTION_COST: 0.002,
  },
};

const ASSETS = ['FBMKLCI', 'GOLD', 'BITCOIN', 'ABF', 'MAYBANK', 'TENAGA', 'FCPO'];

const ASSET_COLORS = {
  FBMKLCI: '#1f77b4',
  GOLD: '#ff7f0e',
  BITCOIN: '#2ca02c',
  ABF: '#d62728',
  MAYBANK: '#9467bd',
  TENAGA: '#8c564b',
  FCPO: '#e377c2',
};

// Part 1.1 Exact Console Stdout (Pages 5–6)
const PART_1_1_STDOUT = `================================================================================
PART 1.1 DATA LOADING
================================================================================

Files Available In Current Directory:

['.config', 'BITCOIN.csv', 'TENAGA.csv', 'GOLD.csv', 'FBMKLCI.csv',
'FCPO.csv', 'ABF.csv', 'MAYBANK.csv', 'sample_data']

✔ FBMKLCI: 2379 rows x 8 columns loaded.
✔ GOLD: 2385 rows x 7 columns loaded.
✔ BITCOIN: 3150 rows x 7 columns loaded.
✔ ABF: 2634 rows x 7 columns loaded.
✔ MAYBANK: 2642 rows x 9 columns loaded.
✔ TENAGA: 2629 rows x 7 columns loaded.
✔ FCPO: 2542 rows x 7 columns loaded.

================================================================================
DATA LOADING COMPLETED
================================================================================

Successfully Loaded 7 Datasets.`;

// Part 1.2 Exact Dataset Verification Stdout (Pages 7–8)
const PART_1_2_VERIFICATION = [
  {
    asset: 'FBMKLCI',
    rows: 2379,
    cols: 8,
    cleanedRows: 2379,
    columns: [
      'Date',
      'Open',
      'High',
      'Low',
      'Price',
      'Adj Close (Adjusted close price adjusted for splits and dividend and/or capital gain distributions.)',
      'Volume',
      'Column1',
    ],
  },
  {
    asset: 'GOLD',
    rows: 2385,
    cols: 7,
    cleanedRows: 2385,
    columns: ['Date', 'Price', 'Open', 'High', 'Low', 'Vol.', 'Change %'],
  },
  {
    asset: 'BITCOIN',
    rows: 3150,
    cols: 7,
    cleanedRows: 3150,
    columns: ['Date', 'Price', 'Open', 'High', 'Low', 'Vol.', 'Change %'],
  },
  {
    asset: 'ABF',
    rows: 2634,
    cols: 7,
    cleanedRows: 2634,
    columns: ['Date', 'Open', 'High', 'Low', 'Price', 'Volume', 'Column1'],
  },
  {
    asset: 'MAYBANK',
    rows: 2642,
    cols: 9,
    cleanedRows: 2183,
    columns: [
      'Date',
      'Open',
      'High',
      'Low',
      'Close (Close price adjusted for splits.)',
      'Adj Close (Adjusted close price adjusted for splits and dividend and/or capital gain distributions.)',
      'Volume',
      'Column1',
      'Price',
    ],
  },
  {
    asset: 'TENAGA',
    rows: 2629,
    cols: 7,
    cleanedRows: 2629,
    columns: ['Date', 'Price', 'Open', 'High', 'Low', 'Vol.', 'Change %'],
  },
  {
    asset: 'FCPO',
    rows: 2542,
    cols: 7,
    cleanedRows: 2542,
    columns: ['Date', 'Price', 'Open', 'High', 'Low', 'Vol.', 'Change %'],
  },
];

// Part 2.1: Basic Statistical Summary (Page 12)
const BASIC_STATS_TABLE = [
  { asset: 'FBMKLCI', count: 2378, meanDaily: 0.0027, annMean: 0.69, stdDaily: 0.7078, annVol: 11.24, minDaily: -5.26, maxDaily: 6.85 },
  { asset: 'GOLD', count: 2384, meanDaily: 0.0634, annMean: 15.98, stdDaily: 1.1254, annVol: 17.86, minDaily: -11.39, maxDaily: 6.07 },
  { asset: 'BITCOIN', count: 3149, meanDaily: 0.1327, annMean: 33.44, stdDaily: 3.6656, annVol: 58.19, minDaily: -49.74, maxDaily: 101.63 },
  { asset: 'ABF', count: 2633, meanDaily: 0.0050, annMean: 1.25, stdDaily: 0.4735, annVol: 7.52, minDaily: -7.39, maxDaily: 13.56 },
  { asset: 'MAYBANK', count: 2182, meanDaily: 0.0202, annMean: 5.10, stdDaily: 0.7486, annVol: 11.88, minDaily: -6.86, maxDaily: 5.56 },
  { asset: 'TENAGA', count: 2628, meanDaily: 0.0054, annMean: 1.35, stdDaily: 1.1244, annVol: 17.85, minDaily: -6.00, maxDaily: 9.21 },
  { asset: 'FCPO', count: 2541, meanDaily: 0.0437, annMean: 11.01, stdDaily: 1.8227, annVol: 28.93, minDaily: -10.02, maxDaily: 10.91 },
];

// Part 2.5: 7x7 Correlation Matrix (Page 19)
const CORRELATION_MATRIX = {
  FBMKLCI: [1.000, 0.022, -0.013, 0.055, -0.017, -0.000, 0.028],
  GOLD: [0.022, 1.000, 0.013, -0.026, 0.043, 0.011, -0.027],
  BITCOIN: [-0.013, 0.013, 1.000, -0.018, -0.014, 0.013, 0.002],
  ABF: [0.055, -0.026, -0.018, 1.000, 0.003, 0.040, 0.070],
  MAYBANK: [-0.017, 0.043, -0.014, 0.003, 1.000, -0.018, -0.004],
  TENAGA: [-0.000, 0.011, 0.013, 0.040, -0.018, 1.000, -0.008],
  FCPO: [0.028, -0.027, 0.002, 0.070, -0.004, -0.008, 1.000],
};

// Part 2.6: Key Findings & Interpretation (Pages 20–21)
const PART_2_6_FINDINGS = [
  'Bitcoin demonstrates the highest return potential and volatility among the selected assets. While it offers significant growth opportunities, it also exposes investors to substantial short-term price fluctuations and higher investment risk.',
  'Gold and ABF Bond ETF exhibit relatively lower volatility, making them more defensive investments during periods of market uncertainty. These assets may contribute to portfolio stability and risk reduction.',
  'FBMKLCI, Maybank, and Tenaga represent the Malaysian equity market and generally display moderate risk-return characteristics. Their behaviour reflects broader market conditions and economic performance in Malaysia.',
  'FCPO exhibits higher price fluctuations compared to traditional equity and fixed-income assets, reflecting the cyclical nature of commodity markets and sensitivity to global supply and demand conditions.',
  'The cumulative return comparison shows substantial performance differences among the selected assets, indicating that individual asset classes experience different growth patterns over time.',
  'The correlation analysis suggests that many assets are not perfectly correlated, providing opportunities for diversification. Combining assets with different risk-return characteristics may improve portfolio stability and enhance risk-adjusted performance.',
];

// Part 3.1.3: Technical Indicator Verification Stdout & Sample Tail (Page 26)
const PART_3_1_3_STDOUT = `================================================================================
PART 3.1.3: TECHNICAL INDICATOR CALCULATION & VERIFICATION
================================================================================
✔ Indicators calculated for FBMKLCI. Data size: 2379 rows.
✔ Indicators calculated for GOLD. Data size: 2385 rows.
✔ Indicators calculated for BITCOIN. Data size: 3150 rows.
✔ Indicators calculated for ABF. Data size: 2634 rows.
✔ Indicators calculated for MAYBANK. Data size: 2183 rows.
✔ Indicators calculated for TENAGA. Data size: 2629 rows.
✔ Indicators calculated for FCPO. Data size: 2542 rows.

ALL ASSETS HAVE COMPLETED TECHNICAL INDICATOR CALCULATION.`;

const BITCOIN_INDICATOR_TAIL = [
  { index: 3145, price: 344235, ma50: 306981.24, ma200: 286354.985, macd: 10438.717870, rsi: 72.794036 },
  { index: 3146, price: 344539, ma50: 308545.46, ma200: 286698.890, macd: 10374.641078, rsi: 75.218588 },
  { index: 3147, price: 341531, ma50: 310056.08, ma200: 287016.540, macd: 9966.254519, rsi: 69.730484 },
  { index: 3148, price: 342721, ma50: 311663.88, ma200: 287331.035, macd: 9627.646764, rsi: 81.541280 },
  { index: 3149, price: 342302, ma50: 313289.38, ma200: 287634.930, macd: 9219.214515, rsi: 79.893095 },
];

// Part 3.5: AI Log (Pages 31–32)
const AI_LOG_TABLE = [
  { idx: 0, asset: 'BITCOIN', prompt: 'Suggest a technical trading strategy for Bitcoin.', aiSuggestion: 'RSI + Trend Filter', modification: 'Kept original', finalStrategy: 'RSI + MACD' },
  { idx: 1, asset: 'GOLD', prompt: 'Suggest a technical trading strategy for Gold.', aiSuggestion: 'EMA Crossover', modification: 'Adjusted EMA period', finalStrategy: 'EMA Crossover' },
  { idx: 2, asset: 'FBMKLCI', prompt: 'Suggest a technical trading strategy for FBMKLCI.', aiSuggestion: 'MACD', modification: 'Added EMA confirmation', finalStrategy: 'MACD' },
  { idx: 3, asset: 'MAYBANK', prompt: 'Suggest a technical trading strategy for Maybank.', aiSuggestion: 'RSI + MACD', modification: 'Added RSI threshold', finalStrategy: 'RSI + MACD' },
  { idx: 4, asset: 'TENAGA', prompt: 'Suggest a technical trading strategy for Tenaga.', aiSuggestion: 'Stochastic Oscillator', modification: 'Kept original', finalStrategy: 'Stochastic' },
  { idx: 5, asset: 'FCPO', prompt: 'Suggest a technical trading strategy for FCPO.', aiSuggestion: 'ATR Breakout', modification: 'Added trend confirmation', finalStrategy: 'ATR Breakout' },
  { idx: 6, asset: 'ABF', prompt: 'Suggest a technical trading strategy for ABF ETF.', aiSuggestion: 'Volatility Filter', modification: 'Kept original', finalStrategy: 'Volatility Filter' },
];

// Part 4.1: Data Split Row Counts (Pages 34–35)
const DATA_SPLIT_TABLE = [
  { asset: 'FBMKLCI', training: 1955, validation: 244, forward: 180, total: 2379 },
  { asset: 'GOLD', training: 1987, validation: 201, forward: 197, total: 2385 },
  { asset: 'BITCOIN', training: 2512, validation: 365, forward: 273, total: 3150 },
  { asset: 'ABF', training: 2210, validation: 244, forward: 180, total: 2634 },
  { asset: 'MAYBANK', training: 1759, validation: 244, forward: 180, total: 2183 },
  { asset: 'TENAGA', training: 2204, validation: 244, forward: 181, total: 2629 },
  { asset: 'FCPO', training: 2202, validation: 200, forward: 140, total: 2542 },
];

// Parts 5.1, 6 & 7.1: Complete 63-Row Backtesting Results
const MASTER_RESULTS = [
  // PART 5.1: TRAINING (2016-2024)
  { id: 0, asset: 'FBMKLCI', period: 'Training', strategy: 'Human', returnPct: -17.25, annualReturnPct: -2.41, maxDdPct: -29.45, sharpe: -0.73, winRatePct: 47.89 },
  { id: 3, asset: 'FBMKLCI', period: 'Training', strategy: 'AI', returnPct: -7.50, annualReturnPct: -1.00, maxDdPct: -7.67, sharpe: -2.54, winRatePct: 28.26 },
  { id: 6, asset: 'FBMKLCI', period: 'Training', strategy: 'Benchmark', returnPct: 0.22, annualReturnPct: 0.03, maxDdPct: -35.64, sharpe: -0.21, winRatePct: 49.62 },

  { id: 9, asset: 'GOLD', period: 'Training', strategy: 'Human', returnPct: 59.69, annualReturnPct: 6.12, maxDdPct: -24.59, sharpe: 0.29, winRatePct: 53.48 },
  { id: 12, asset: 'GOLD', period: 'Training', strategy: 'AI', returnPct: -12.03, annualReturnPct: -1.61, maxDdPct: -12.12, sharpe: -2.81, winRatePct: 18.18 },
  { id: 15, asset: 'GOLD', period: 'Training', strategy: 'Benchmark', returnPct: 143.01, annualReturnPct: 11.92, maxDdPct: -21.54, sharpe: 0.61, winRatePct: 53.23 },

  { id: 18, asset: 'BITCOIN', period: 'Training', strategy: 'Human', returnPct: 668.00, annualReturnPct: 22.69, maxDdPct: -63.73, sharpe: 0.65, winRatePct: 51.46 },
  { id: 21, asset: 'BITCOIN', period: 'Training', strategy: 'AI', returnPct: -0.97, annualReturnPct: -0.10, maxDdPct: -17.34, sharpe: -0.50, winRatePct: 30.00 },
  { id: 24, asset: 'BITCOIN', period: 'Training', strategy: 'Benchmark', returnPct: 977.69, annualReturnPct: 26.93, maxDdPct: -78.70, sharpe: 0.63, winRatePct: 51.77 },

  { id: 27, asset: 'ABF', period: 'Training', strategy: 'Human', returnPct: 7.18, annualReturnPct: 0.79, maxDdPct: -13.15, sharpe: -0.27, winRatePct: 57.88 },
  { id: 30, asset: 'ABF', period: 'Training', strategy: 'AI', returnPct: -15.43, annualReturnPct: -1.89, maxDdPct: -15.44, sharpe: -3.72, winRatePct: 16.67 },
  { id: 33, asset: 'ABF', period: 'Training', strategy: 'Benchmark', returnPct: 15.03, annualReturnPct: 1.61, maxDdPct: -16.04, sharpe: -0.14, winRatePct: 58.17 },

  { id: 36, asset: 'MAYBANK', period: 'Training', strategy: 'Human', returnPct: 20.34, annualReturnPct: 2.69, maxDdPct: -10.85, sharpe: -0.01, winRatePct: 52.77 },
  { id: 39, asset: 'MAYBANK', period: 'Training', strategy: 'AI', returnPct: -2.54, annualReturnPct: -0.37, maxDdPct: -2.54, sharpe: -3.78, winRatePct: 25.81 },
  { id: 42, asset: 'MAYBANK', period: 'Training', strategy: 'Benchmark', returnPct: 25.22, annualReturnPct: 3.27, maxDdPct: -35.24, sharpe: 0.08, winRatePct: 53.11 },

  { id: 45, asset: 'TENAGA', period: 'Training', strategy: 'Human', returnPct: 22.39, annualReturnPct: 2.34, maxDdPct: -33.85, sharpe: -0.02, winRatePct: 49.88 },
  { id: 48, asset: 'TENAGA', period: 'Training', strategy: 'AI', returnPct: -5.85, annualReturnPct: -0.69, maxDdPct: -14.01, sharpe: -1.00, winRatePct: 32.31 },
  { id: 51, asset: 'TENAGA', period: 'Training', strategy: 'Benchmark', returnPct: 12.27, annualReturnPct: 1.33, maxDdPct: -51.42, sharpe: -0.00, winRatePct: 48.42 },

  { id: 54, asset: 'FCPO', period: 'Training', strategy: 'Human', returnPct: 16.81, annualReturnPct: 1.79, maxDdPct: -64.27, sharpe: 0.06, winRatePct: 52.77 },
  { id: 57, asset: 'FCPO', period: 'Training', strategy: 'AI', returnPct: -7.17, annualReturnPct: -0.85, maxDdPct: -12.97, sharpe: -1.01, winRatePct: 26.32 },
  { id: 60, asset: 'FCPO', period: 'Training', strategy: 'Benchmark', returnPct: 111.84, annualReturnPct: 8.97, maxDdPct: -61.48, sharpe: 0.34, winRatePct: 51.52 },

  // PART 6: VALIDATION (2025) — exact notebook order (sorted by Asset, Strategy)
  { id: 31, asset: 'ABF', period: 'Validation', strategy: 'AI', returnPct: -0.40, annualReturnPct: -0.41, maxDdPct: -0.40, sharpe: -5.00, winRatePct: 0.00 },
  { id: 34, asset: 'ABF', period: 'Validation', strategy: 'Benchmark', returnPct: 0.45, annualReturnPct: 0.47, maxDdPct: -4.03, sharpe: -0.42, winRatePct: 57.38 },
  { id: 28, asset: 'ABF', period: 'Validation', strategy: 'Human', returnPct: -0.32, annualReturnPct: -0.33, maxDdPct: -0.61, sharpe: -3.59, winRatePct: 33.33 },

  { id: 22, asset: 'BITCOIN', period: 'Validation', strategy: 'AI', returnPct: -0.24, annualReturnPct: -0.17, maxDdPct: -2.32, sharpe: -1.24, winRatePct: 42.86 },
  { id: 25, asset: 'BITCOIN', period: 'Validation', strategy: 'Benchmark', returnPct: -16.19, annualReturnPct: -11.48, maxDdPct: -32.30, sharpe: -0.34, winRatePct: 48.63 },
  { id: 19, asset: 'BITCOIN', period: 'Validation', strategy: 'Human', returnPct: -20.96, annualReturnPct: -14.99, maxDdPct: -24.46, sharpe: -1.32, winRatePct: 44.63 },

  { id: 4, asset: 'FBMKLCI', period: 'Validation', strategy: 'AI', returnPct: -0.07, annualReturnPct: -0.07, maxDdPct: -0.20, sharpe: -5.00, winRatePct: 50.00 },
  { id: 7, asset: 'FBMKLCI', period: 'Validation', strategy: 'Benchmark', returnPct: 2.69, annualReturnPct: 2.78, maxDdPct: -14.40, sharpe: 0.04, winRatePct: 51.03 },
  { id: 1, asset: 'FBMKLCI', period: 'Validation', strategy: 'Human', returnPct: 4.05, annualReturnPct: 4.18, maxDdPct: -1.86, sharpe: 0.36, winRatePct: 54.55 },

  { id: 58, asset: 'FCPO', period: 'Validation', strategy: 'AI', returnPct: 0.43, annualReturnPct: 0.54, maxDdPct: -0.20, sharpe: -3.30, winRatePct: 50.00 },
  { id: 61, asset: 'FCPO', period: 'Validation', strategy: 'Benchmark', returnPct: -13.82, annualReturnPct: -17.09, maxDdPct: -22.58, sharpe: -0.74, winRatePct: 52.79 },
  { id: 55, asset: 'FCPO', period: 'Validation', strategy: 'Human', returnPct: 0.00, annualReturnPct: 0.00, maxDdPct: 0.00, sharpe: -5.00, winRatePct: 0.00 },

  { id: 13, asset: 'GOLD', period: 'Validation', strategy: 'AI', returnPct: 0.99, annualReturnPct: 1.24, maxDdPct: -0.75, sharpe: -1.03, winRatePct: 28.57 },
  { id: 16, asset: 'GOLD', period: 'Validation', strategy: 'Benchmark', returnPct: 64.01, annualReturnPct: 85.95, maxDdPct: -9.15, sharpe: 2.74, winRatePct: 59.50 },
  { id: 10, asset: 'GOLD', period: 'Validation', strategy: 'Human', returnPct: 1.17, annualReturnPct: 1.47, maxDdPct: 0.00, sharpe: -1.16, winRatePct: 100.00 },

  { id: 40, asset: 'MAYBANK', period: 'Validation', strategy: 'AI', returnPct: 0.53, annualReturnPct: 0.54, maxDdPct: -0.31, sharpe: -3.19, winRatePct: 57.14 },
  { id: 43, asset: 'MAYBANK', period: 'Validation', strategy: 'Benchmark', returnPct: -0.31, annualReturnPct: -0.32, maxDdPct: -18.06, sharpe: -0.18, winRatePct: 51.52 },
  { id: 37, asset: 'MAYBANK', period: 'Validation', strategy: 'Human', returnPct: -0.10, annualReturnPct: -0.10, maxDdPct: -2.42, sharpe: -0.96, winRatePct: 53.66 },

  { id: 49, asset: 'TENAGA', period: 'Validation', strategy: 'AI', returnPct: 0.45, annualReturnPct: 0.46, maxDdPct: -1.19, sharpe: -1.20, winRatePct: 20.00 },
  { id: 52, asset: 'TENAGA', period: 'Validation', strategy: 'Benchmark', returnPct: -7.23, annualReturnPct: -7.46, maxDdPct: -16.11, sharpe: -0.48, winRatePct: 49.54 },
  { id: 46, asset: 'TENAGA', period: 'Validation', strategy: 'Human', returnPct: 0.00, annualReturnPct: 0.00, maxDdPct: 0.00, sharpe: -5.00, winRatePct: 0.00 },

  // PART 7.1: FORWARD TEST (Jan–Sep 2026)
  { id: 2, asset: 'FBMKLCI', period: 'Forward', strategy: 'Human', returnPct: 0.00, annualReturnPct: 0.00, sharpe: -5.00, maxDdPct: 0.00, winRatePct: 0.00 },
  { id: 5, asset: 'FBMKLCI', period: 'Forward', strategy: 'AI', returnPct: -1.75, annualReturnPct: -2.45, sharpe: -3.92, maxDdPct: -1.83, winRatePct: 16.67 },
  { id: 8, asset: 'FBMKLCI', period: 'Forward', strategy: 'Benchmark', returnPct: -1.74, annualReturnPct: -2.43, sharpe: -0.48, maxDdPct: -7.19, winRatePct: 48.60 },

  { id: 11, asset: 'GOLD', period: 'Forward', strategy: 'Human', returnPct: 0.00, annualReturnPct: 0.00, sharpe: -5.00, maxDdPct: 0.00, winRatePct: 0.00 },
  { id: 14, asset: 'GOLD', period: 'Forward', strategy: 'AI', returnPct: -3.26, annualReturnPct: -4.15, sharpe: -3.26, maxDdPct: -3.26, winRatePct: 20.00 },
  { id: 17, asset: 'GOLD', period: 'Forward', strategy: 'Benchmark', returnPct: -4.20, annualReturnPct: -5.34, sharpe: -0.14, maxDdPct: -25.45, winRatePct: 50.00 },

  { id: 20, asset: 'BITCOIN', period: 'Forward', strategy: 'Human', returnPct: 6.15, annualReturnPct: 5.66, sharpe: 0.34, maxDdPct: -4.46, winRatePct: 57.69 },
  { id: 23, asset: 'BITCOIN', period: 'Forward', strategy: 'AI', returnPct: 5.13, annualReturnPct: 4.73, sharpe: 0.43, maxDdPct: -0.21, winRatePct: 50.00 },
  { id: 26, asset: 'BITCOIN', period: 'Forward', strategy: 'Benchmark', returnPct: -5.45, annualReturnPct: -5.04, sharpe: -0.06, maxDdPct: -38.47, winRatePct: 48.53 },

  { id: 29, asset: 'ABF', period: 'Forward', strategy: 'Human', returnPct: 0.00, annualReturnPct: 0.00, sharpe: -5.00, maxDdPct: 0.00, winRatePct: 0.00 },
  { id: 32, asset: 'ABF', period: 'Forward', strategy: 'AI', returnPct: 0.00, annualReturnPct: 0.00, sharpe: -5.00, maxDdPct: 0.00, winRatePct: 0.00 },
  { id: 35, asset: 'ABF', period: 'Forward', strategy: 'Benchmark', returnPct: -4.89, annualReturnPct: -6.78, sharpe: -1.31, maxDdPct: -6.14, winRatePct: 51.82 },

  { id: 38, asset: 'MAYBANK', period: 'Forward', strategy: 'Human', returnPct: 0.00, annualReturnPct: 0.00, sharpe: -5.00, maxDdPct: 0.00, winRatePct: 0.00 },
  { id: 41, asset: 'MAYBANK', period: 'Forward', strategy: 'AI', returnPct: 0.00, annualReturnPct: 0.00, sharpe: -5.00, maxDdPct: 0.00, winRatePct: 0.00 },
  { id: 44, asset: 'MAYBANK', period: 'Forward', strategy: 'Benchmark', returnPct: 15.49, annualReturnPct: 22.33, sharpe: 1.25, maxDdPct: -10.55, winRatePct: 56.14 },

  { id: 47, asset: 'TENAGA', period: 'Forward', strategy: 'Human', returnPct: 0.00, annualReturnPct: 0.00, sharpe: -5.00, maxDdPct: 0.00, winRatePct: 0.00 },
  { id: 50, asset: 'TENAGA', period: 'Forward', strategy: 'AI', returnPct: -2.19, annualReturnPct: -3.04, sharpe: -2.46, maxDdPct: -2.27, winRatePct: 33.33 },
  { id: 53, asset: 'TENAGA', period: 'Forward', strategy: 'Benchmark', returnPct: -6.14, annualReturnPct: -8.44, sharpe: -0.74, maxDdPct: -14.17, winRatePct: 49.03 },

  { id: 56, asset: 'FCPO', period: 'Forward', strategy: 'Human', returnPct: 0.00, annualReturnPct: 0.00, sharpe: -5.00, maxDdPct: 0.00, winRatePct: 0.00 },
  { id: 59, asset: 'FCPO', period: 'Forward', strategy: 'AI', returnPct: 0.00, annualReturnPct: 0.00, sharpe: -5.00, maxDdPct: 0.00, winRatePct: 0.00 },
  { id: 62, asset: 'FCPO', period: 'Forward', strategy: 'Benchmark', returnPct: 13.88, annualReturnPct: 26.36, sharpe: 1.03, maxDdPct: -9.25, winRatePct: 52.90 },
];

// Part 5.5: Best Training Strategy Summary (Pages 64–65)
const PART_5_5_BEST_TRAINING = [
  { id: 18, asset: 'BITCOIN', strategy: 'Human', returnPct: 668.00, annualReturnPct: 22.69, sharpe: 0.65, maxDdPct: -63.73, winRatePct: 51.46 },
  { id: 15, asset: 'GOLD', strategy: 'Benchmark', returnPct: 143.01, annualReturnPct: 11.92, sharpe: 0.61, maxDdPct: -21.54, winRatePct: 53.23 },
  { id: 60, asset: 'FCPO', strategy: 'Benchmark', returnPct: 111.84, annualReturnPct: 8.97, sharpe: 0.34, maxDdPct: -61.48, winRatePct: 51.52 },
  { id: 42, asset: 'MAYBANK', strategy: 'Benchmark', returnPct: 25.22, annualReturnPct: 3.27, sharpe: 0.08, maxDdPct: -35.24, winRatePct: 53.11 },
  { id: 51, asset: 'TENAGA', strategy: 'Benchmark', returnPct: 12.27, annualReturnPct: 1.33, sharpe: -0.00, maxDdPct: -51.42, winRatePct: 48.42 },
  { id: 33, asset: 'ABF', strategy: 'Benchmark', returnPct: 15.03, annualReturnPct: 1.61, sharpe: -0.14, maxDdPct: -16.04, winRatePct: 58.17 },
  { id: 6, asset: 'FBMKLCI', strategy: 'Benchmark', returnPct: 0.22, annualReturnPct: 0.03, sharpe: -0.21, maxDdPct: -35.64, winRatePct: 49.62 },
];

// Part 7.5: Best Forward Strategy Summary (Page 82)
const PART_7_5_BEST_FORWARD = [
  { id: 44, asset: 'MAYBANK', strategy: 'Benchmark', returnPct: 15.49, annualReturnPct: 22.33, sharpe: 1.25, maxDdPct: -10.55, winRatePct: 56.14 },
  { id: 62, asset: 'FCPO', strategy: 'Benchmark', returnPct: 13.88, annualReturnPct: 26.36, sharpe: 1.03, maxDdPct: -9.25, winRatePct: 52.90 },
  { id: 23, asset: 'BITCOIN', strategy: 'AI', returnPct: 5.13, annualReturnPct: 4.73, sharpe: 0.43, maxDdPct: -0.21, winRatePct: 50.00 },
  { id: 17, asset: 'GOLD', strategy: 'Benchmark', returnPct: -4.20, annualReturnPct: -5.34, sharpe: -0.14, maxDdPct: -25.45, winRatePct: 50.00 },
  { id: 8, asset: 'FBMKLCI', strategy: 'Benchmark', returnPct: -1.74, annualReturnPct: -2.43, sharpe: -0.48, maxDdPct: -7.19, winRatePct: 48.60 },
  { id: 53, asset: 'TENAGA', strategy: 'Benchmark', returnPct: -6.14, annualReturnPct: -8.44, sharpe: -0.74, maxDdPct: -14.17, winRatePct: 49.03 },
  { id: 35, asset: 'ABF', strategy: 'Benchmark', returnPct: -4.89, annualReturnPct: -6.78, sharpe: -1.31, maxDdPct: -6.14, winRatePct: 51.82 },
];

// Part 8.1: Best Strategy per Asset & Period (Pages 83–84)
const PART_8_1_BEST_STRATEGY = [
  { id: 16, asset: 'GOLD', period: 'Validation', strategy: 'Benchmark', returnPct: 64.01, sharpe: 2.74, maxDdPct: -9.15, winRatePct: 59.50 },
  { id: 44, asset: 'MAYBANK', period: 'Forward', strategy: 'Benchmark', returnPct: 15.49, sharpe: 1.25, maxDdPct: -10.55, winRatePct: 56.14 },
  { id: 62, asset: 'FCPO', period: 'Forward', strategy: 'Benchmark', returnPct: 13.88, sharpe: 1.03, maxDdPct: -9.25, winRatePct: 52.90 },
  { id: 18, asset: 'BITCOIN', period: 'Training', strategy: 'Human', returnPct: 668.00, sharpe: 0.65, maxDdPct: -63.73, winRatePct: 51.46 },
  { id: 15, asset: 'GOLD', period: 'Training', strategy: 'Benchmark', returnPct: 143.01, sharpe: 0.61, maxDdPct: -21.54, winRatePct: 53.23 },
  { id: 23, asset: 'BITCOIN', period: 'Forward', strategy: 'AI', returnPct: 5.13, sharpe: 0.43, maxDdPct: -0.21, winRatePct: 50.00 },
  { id: 1, asset: 'FBMKLCI', period: 'Validation', strategy: 'Human', returnPct: 4.05, sharpe: 0.36, maxDdPct: -1.86, winRatePct: 54.55 },
  { id: 60, asset: 'FCPO', period: 'Training', strategy: 'Benchmark', returnPct: 111.84, sharpe: 0.34, maxDdPct: -61.48, winRatePct: 51.52 },
  { id: 42, asset: 'MAYBANK', period: 'Training', strategy: 'Benchmark', returnPct: 25.22, sharpe: 0.08, maxDdPct: -35.24, winRatePct: 53.11 },
  { id: 51, asset: 'TENAGA', period: 'Training', strategy: 'Benchmark', returnPct: 12.27, sharpe: -0.00, maxDdPct: -51.42, winRatePct: 48.42 },
  { id: 17, asset: 'GOLD', period: 'Forward', strategy: 'Benchmark', returnPct: -4.20, sharpe: -0.14, maxDdPct: -25.45, winRatePct: 50.00 },
  { id: 33, asset: 'ABF', period: 'Training', strategy: 'Benchmark', returnPct: 15.03, sharpe: -0.14, maxDdPct: -16.04, winRatePct: 58.17 },
  { id: 43, asset: 'MAYBANK', period: 'Validation', strategy: 'Benchmark', returnPct: -0.31, sharpe: -0.18, maxDdPct: -18.06, winRatePct: 51.52 },
  { id: 6, asset: 'FBMKLCI', period: 'Training', strategy: 'Benchmark', returnPct: 0.22, sharpe: -0.21, maxDdPct: -35.64, winRatePct: 49.62 },
  { id: 25, asset: 'BITCOIN', period: 'Validation', strategy: 'Benchmark', returnPct: -16.19, sharpe: -0.34, maxDdPct: -32.30, winRatePct: 48.63 },
  { id: 34, asset: 'ABF', period: 'Validation', strategy: 'Benchmark', returnPct: 0.45, sharpe: -0.42, maxDdPct: -4.03, winRatePct: 57.38 },
  { id: 52, asset: 'TENAGA', period: 'Validation', strategy: 'Benchmark', returnPct: -7.23, sharpe: -0.48, maxDdPct: -16.11, winRatePct: 49.54 },
  { id: 8, asset: 'FBMKLCI', period: 'Forward', strategy: 'Benchmark', returnPct: -1.74, sharpe: -0.48, maxDdPct: -7.19, winRatePct: 48.60 },
  { id: 53, asset: 'TENAGA', period: 'Forward', strategy: 'Benchmark', returnPct: -6.14, sharpe: -0.74, maxDdPct: -14.17, winRatePct: 49.03 },
  { id: 61, asset: 'FCPO', period: 'Validation', strategy: 'Benchmark', returnPct: -13.82, sharpe: -0.74, maxDdPct: -22.58, winRatePct: 52.79 },
  { id: 35, asset: 'ABF', period: 'Forward', strategy: 'Benchmark', returnPct: -4.89, sharpe: -1.31, maxDdPct: -6.14, winRatePct: 51.82 },
];

// Part 8.2: Exact Multi-Index Pivot Table (`consistency_df`, Pages 86–87)
const PART_8_2_PIVOT_ROWS = [
  { asset: 'ABF', strategy: 'AI', annFwd: 0.00, annTrain: -1.89, annValid: -0.41, ddFwd: 0.00, ddTrain: -15.44, ddValid: -0.40, retFwd: 0.00, retTrain: -15.43, retValid: -0.40, shFwd: -5.00, shTrain: -3.72, shValid: -5.00, wrFwd: 0.00, wrTrain: 16.67, wrValid: 0.00 },
  { asset: 'ABF', strategy: 'Benchmark', annFwd: -6.78, annTrain: 1.61, annValid: 0.47, ddFwd: -6.14, ddTrain: -16.04, ddValid: -4.03, retFwd: -4.89, retTrain: 15.03, retValid: 0.45, shFwd: -1.31, shTrain: -0.14, shValid: -0.42, wrFwd: 51.82, wrTrain: 58.17, wrValid: 57.38 },
  { asset: 'ABF', strategy: 'Human', annFwd: 0.00, annTrain: 0.79, annValid: -0.33, ddFwd: 0.00, ddTrain: -13.15, ddValid: -0.61, retFwd: 0.00, retTrain: 7.18, retValid: -0.32, shFwd: -5.00, shTrain: -0.27, shValid: -3.59, wrFwd: 0.00, wrTrain: 57.88, wrValid: 33.33 },

  { asset: 'BITCOIN', strategy: 'AI', annFwd: 4.73, annTrain: -0.10, annValid: -0.17, ddFwd: -0.21, ddTrain: -17.34, ddValid: -2.32, retFwd: 5.13, retTrain: -0.97, retValid: -0.24, shFwd: 0.43, shTrain: -0.50, shValid: -1.24, wrFwd: 50.00, wrTrain: 30.00, wrValid: 42.86 },
  { asset: 'BITCOIN', strategy: 'Benchmark', annFwd: -5.04, annTrain: 26.93, annValid: -11.48, ddFwd: -38.47, ddTrain: -78.70, ddValid: -32.30, retFwd: -5.45, retTrain: 977.69, retValid: -16.19, shFwd: -0.06, shTrain: 0.63, shValid: -0.34, wrFwd: 48.53, wrTrain: 51.77, wrValid: 48.63 },
  { asset: 'BITCOIN', strategy: 'Human', annFwd: 5.66, annTrain: 22.69, annValid: -14.99, ddFwd: -4.46, ddTrain: -63.73, ddValid: -24.46, retFwd: 6.15, retTrain: 668.00, retValid: -20.96, shFwd: 0.34, shTrain: 0.65, shValid: -1.32, wrFwd: 57.69, wrTrain: 51.46, wrValid: 44.63 },

  { asset: 'FBMKLCI', strategy: 'AI', annFwd: -2.45, annTrain: -1.00, annValid: -0.07, ddFwd: -1.83, ddTrain: -7.67, ddValid: -0.20, retFwd: -1.75, retTrain: -7.50, retValid: -0.07, shFwd: -3.92, shTrain: -2.54, shValid: -5.00, wrFwd: 16.67, wrTrain: 28.26, wrValid: 50.00 },
  { asset: 'FBMKLCI', strategy: 'Benchmark', annFwd: -2.43, annTrain: 0.03, annValid: 2.78, ddFwd: -7.19, ddTrain: -35.64, ddValid: -14.40, retFwd: -1.74, retTrain: 0.22, retValid: 2.69, shFwd: -0.48, shTrain: -0.21, shValid: 0.04, wrFwd: 48.60, wrTrain: 49.62, wrValid: 51.03 },
  { asset: 'FBMKLCI', strategy: 'Human', annFwd: 0.00, annTrain: -2.41, annValid: 4.18, ddFwd: 0.00, ddTrain: -29.45, ddValid: -1.86, retFwd: 0.00, retTrain: -17.25, retValid: 4.05, shFwd: -5.00, shTrain: -0.73, shValid: 0.36, wrFwd: 0.00, wrTrain: 47.89, wrValid: 54.55 },

  { asset: 'FCPO', strategy: 'AI', annFwd: 0.00, annTrain: -0.85, annValid: 0.54, ddFwd: 0.00, ddTrain: -12.97, ddValid: -0.20, retFwd: 0.00, retTrain: -7.17, retValid: 0.43, shFwd: -5.00, shTrain: -1.01, shValid: -3.30, wrFwd: 0.00, wrTrain: 26.32, wrValid: 50.00 },
  { asset: 'FCPO', strategy: 'Benchmark', annFwd: 26.36, annTrain: 8.97, annValid: -17.09, ddFwd: -9.25, ddTrain: -61.48, ddValid: -22.58, retFwd: 13.88, retTrain: 111.84, retValid: -13.82, shFwd: 1.03, shTrain: 0.34, shValid: -0.74, wrFwd: 52.90, wrTrain: 51.52, wrValid: 52.79 },
  { asset: 'FCPO', strategy: 'Human', annFwd: 0.00, annTrain: 1.79, annValid: 0.00, ddFwd: 0.00, ddTrain: -64.27, ddValid: 0.00, retFwd: 0.00, retTrain: 16.81, retValid: 0.00, shFwd: -5.00, shTrain: 0.06, shValid: -5.00, wrFwd: 0.00, wrTrain: 52.77, wrValid: 0.00 },

  { asset: 'GOLD', strategy: 'AI', annFwd: -4.15, annTrain: -1.61, annValid: 1.24, ddFwd: -3.26, ddTrain: -12.12, ddValid: -0.75, retFwd: -3.26, retTrain: -12.03, retValid: 0.99, shFwd: -3.26, shTrain: -2.81, shValid: -1.03, wrFwd: 20.00, wrTrain: 18.18, wrValid: 28.57 },
  { asset: 'GOLD', strategy: 'Benchmark', annFwd: -5.34, annTrain: 11.92, annValid: 85.95, ddFwd: -25.45, ddTrain: -21.54, ddValid: -9.15, retFwd: -4.20, retTrain: 143.01, retValid: 64.01, shFwd: -0.14, shTrain: 0.61, shValid: 2.74, wrFwd: 50.00, wrTrain: 53.23, wrValid: 59.50 },
  { asset: 'GOLD', strategy: 'Human', annFwd: 0.00, annTrain: 6.12, annValid: 1.47, ddFwd: 0.00, ddTrain: -24.59, ddValid: 0.00, retFwd: 0.00, retTrain: 59.69, retValid: 1.17, shFwd: -5.00, shTrain: 0.29, shValid: -1.16, wrFwd: 0.00, wrTrain: 53.48, wrValid: 100.00 },

  { asset: 'MAYBANK', strategy: 'AI', annFwd: 0.00, annTrain: -0.37, annValid: 0.54, ddFwd: 0.00, ddTrain: -2.54, ddValid: -0.31, retFwd: 0.00, retTrain: -2.54, retValid: 0.53, shFwd: -5.00, shTrain: -3.78, shValid: -3.19, wrFwd: 0.00, wrTrain: 25.81, wrValid: 57.14 },
  { asset: 'MAYBANK', strategy: 'Benchmark', annFwd: 22.33, annTrain: 3.27, annValid: -0.32, ddFwd: -10.55, ddTrain: -35.24, ddValid: -18.06, retFwd: 15.49, retTrain: 25.22, retValid: -0.31, shFwd: 1.25, shTrain: 0.08, shValid: -0.18, wrFwd: 56.14, wrTrain: 53.11, wrValid: 51.52 },
  { asset: 'MAYBANK', strategy: 'Human', annFwd: 0.00, annTrain: 2.69, annValid: -0.10, ddFwd: 0.00, ddTrain: -10.85, ddValid: -2.42, retFwd: 0.00, retTrain: 20.34, retValid: -0.10, shFwd: -5.00, shTrain: -0.01, shValid: -0.96, wrFwd: 0.00, wrTrain: 52.77, wrValid: 53.66 },

  { asset: 'TENAGA', strategy: 'AI', annFwd: -3.04, annTrain: -0.69, annValid: 0.46, ddFwd: -2.27, ddTrain: -14.01, ddValid: -1.19, retFwd: -2.19, retTrain: -5.85, retValid: 0.45, shFwd: -2.46, shTrain: -1.00, shValid: -1.20, wrFwd: 33.33, wrTrain: 32.31, wrValid: 20.00 },
  { asset: 'TENAGA', strategy: 'Benchmark', annFwd: -8.44, annTrain: 1.33, annValid: -7.46, ddFwd: -14.17, ddTrain: -51.42, ddValid: -16.11, retFwd: -6.14, retTrain: 12.27, retValid: -7.23, shFwd: -0.74, shTrain: 0.00, shValid: -0.48, wrFwd: 49.03, wrTrain: 48.42, wrValid: 49.54 },
  { asset: 'TENAGA', strategy: 'Human', annFwd: 0.00, annTrain: 2.34, annValid: 0.00, ddFwd: 0.00, ddTrain: -33.85, ddValid: 0.00, retFwd: 0.00, retTrain: 22.39, retValid: 0.00, shFwd: -5.00, shTrain: -0.02, shValid: -5.00, wrFwd: 0.00, wrTrain: 49.88, wrValid: 0.00 },
];

// Part 8.3: Strategy Consistency Analysis (`Out[79]`, Page 89)
const CONSISTENCY_TABLE = [
  { idx: 0, asset: 'FBMKLCI', trainingSharpe: -0.73, forwardSharpe: -5.00, difference: -4.27 },
  { idx: 1, asset: 'GOLD', trainingSharpe: 0.29, forwardSharpe: -5.00, difference: -5.29 },
  { idx: 2, asset: 'BITCOIN', trainingSharpe: 0.65, forwardSharpe: 0.34, difference: -0.31 },
  { idx: 3, asset: 'ABF', trainingSharpe: -0.27, forwardSharpe: -5.00, difference: -4.73 },
  { idx: 4, asset: 'MAYBANK', trainingSharpe: -0.01, forwardSharpe: -5.00, difference: -4.99 },
  { idx: 5, asset: 'TENAGA', trainingSharpe: -0.02, forwardSharpe: -5.00, difference: -4.98 },
  { idx: 6, asset: 'FCPO', trainingSharpe: 0.06, forwardSharpe: -5.00, difference: -5.06 },
];

// Part 9.3: Equal Weight Portfolio Metrics (Pages 94–95)
const PORTFOLIO_METRICS_TABLE = [
  { idx: 0, metric: 'Portfolio Return (%)', value: '47.04' },
  { idx: 1, metric: 'Portfolio Sharpe Ratio', value: '0.06' },
  { idx: 2, metric: 'Portfolio Max Drawdown (%)', value: '-33.62' },
];

// Part 10: Sensitivity Analysis (Page 100)
const SENSITIVITY_DATA = [
  { idx: 0, label: 'MA(40, 160)', fast: 40, slow: 160, returnPct: -17.41, isBaseline: false },
  { idx: 1, label: 'MA(50, 200)', fast: 50, slow: 200, returnPct: -15.70, isBaseline: true },
  { idx: 2, label: 'MA(60, 240)', fast: 60, slow: 240, returnPct: -10.88, isBaseline: false },
];

// Final Verification Cell (Page 101)
const FINAL_CELL_101_STDOUT = `10000.0
8274.530786126938
{'Return %': np.float64(-17.25), 'Annual Return %': np.float64(-2.41),
'Sharpe': np.float64(-0.73), 'Max DD %': -29.45, 'Win Rate %':
np.float64(47.89)}`;

// ============================================================================
// 2. FAITHFUL TIME-SERIES & HISTOGRAM SYNTHESIS MATCHING EVERY COLAB FIGURE
// ============================================================================

function buildPiecewiseSeries(keyframes, step, noiseAmp, seedOffset = 1) {
  const out = [];
  for (let i = 0; i < keyframes.length - 1; i++) {
    const a = keyframes[i];
    const b = keyframes[i + 1];
    const span = Math.max(1, b.x - a.x);
    const count = Math.max(1, Math.round(span / step));
    for (let s = 0; s < count; s++) {
      const t = s / count;
      const x = Math.round(a.x + t * span);
      const base = a.y + t * (b.y - a.y);
      const wave =
        Math.sin((x + seedOffset * 17) * 0.23) * noiseAmp * 0.55 +
        Math.cos((x + seedOffset * 31) * 0.61) * noiseAmp * 0.30 +
        Math.sin((x + seedOffset * 7) * 1.37) * noiseAmp * 0.15;
      const y = s === 0 ? a.y : Number((base + wave).toFixed(4));
      out.push({ x, y });
    }
  }
  const last = keyframes[keyframes.length - 1];
  out.push({ x: last.x, y: last.y });
  return out;
}

const FULL_HISTORY_PRICES = {
  FBMKLCI: buildPiecewiseSeries(
    [
      { x: 0, y: 1660 }, { x: 150, y: 1755 }, { x: 320, y: 1420 }, { x: 520, y: 1665 },
      { x: 750, y: 1385 }, { x: 1000, y: 1500 }, { x: 1200, y: 1580 }, { x: 1450, y: 1620 },
      { x: 1600, y: 1220 }, { x: 1750, y: 1595 }, { x: 1950, y: 1720 }, { x: 2070, y: 1895 },
      { x: 2250, y: 1765 }, { x: 2379, y: 1644 },
    ],
    22, 24, 1
  ),
  GOLD: buildPiecewiseSeries(
    [
      { x: 0, y: 1080 }, { x: 250, y: 1320 }, { x: 550, y: 1290 }, { x: 850, y: 1540 },
      { x: 1020, y: 2040 }, { x: 1300, y: 1810 }, { x: 1450, y: 1980 }, { x: 1600, y: 1680 },
      { x: 1800, y: 2020 }, { x: 2020, y: 2780 }, { x: 2225, y: 5350 }, { x: 2320, y: 4050 },
      { x: 2385, y: 4185 },
    ],
    22, 65, 2
  ),
  BITCOIN: buildPiecewiseSeries(
    [
      { x: 0, y: 41000 }, { x: 350, y: 14500 }, { x: 520, y: 51000 }, { x: 750, y: 31000 },
      { x: 960, y: 46000 }, { x: 1150, y: 282000 }, { x: 1260, y: 135000 }, { x: 1380, y: 274000 },
      { x: 1620, y: 74000 }, { x: 1980, y: 138000 }, { x: 2220, y: 342000 }, { x: 2520, y: 472000 },
      { x: 2630, y: 365000 }, { x: 2790, y: 512000 }, { x: 2940, y: 245000 }, { x: 3150, y: 342302 },
    ],
    28, 11000, 3
  ),
  ABF: buildPiecewiseSeries(
    [
      { x: 0, y: 1.165 }, { x: 260, y: 1.258 }, { x: 520, y: 1.255 }, { x: 800, y: 1.195 },
      { x: 1060, y: 1.132 }, { x: 1480, y: 1.268 }, { x: 1595, y: 1.341 }, { x: 1610, y: 1.185 },
      { x: 1800, y: 1.205 }, { x: 2150, y: 1.142 }, { x: 2420, y: 1.078 }, { x: 2634, y: 1.058 },
    ],
    24, 0.008, 4
  ),
  MAYBANK: buildPiecewiseSeries(
    [
      { x: 0, y: 1.095 }, { x: 250, y: 0.885 }, { x: 550, y: 0.985 }, { x: 780, y: 0.775 },
      { x: 1050, y: 0.735 }, { x: 1220, y: 0.825 }, { x: 1450, y: 0.745 }, { x: 1570, y: 0.525 },
      { x: 1700, y: 0.715 }, { x: 1920, y: 0.705 }, { x: 2080, y: 0.795 }, { x: 2183, y: 0.755 },
    ],
    20, 0.015, 5
  ),
  TENAGA: buildPiecewiseSeries(
    [
      { x: 0, y: 13.1 }, { x: 280, y: 14.4 }, { x: 560, y: 16.2 }, { x: 850, y: 13.6 },
      { x: 1180, y: 9.6 }, { x: 1580, y: 8.0 }, { x: 1920, y: 10.1 }, { x: 2140, y: 14.9 },
      { x: 2400, y: 13.2 }, { x: 2560, y: 14.7 }, { x: 2629, y: 12.85 },
    ],
    24, 0.28, 6
  ),
  FCPO: buildPiecewiseSeries(
    [
      { x: 0, y: 2250 }, { x: 270, y: 3290 }, { x: 540, y: 2420 }, { x: 720, y: 1780 },
      { x: 980, y: 3120 }, { x: 1080, y: 2040 }, { x: 1450, y: 5450 }, { x: 1525, y: 8150 },
      { x: 1640, y: 3250 }, { x: 1950, y: 3720 }, { x: 2180, y: 5320 }, { x: 2350, y: 3980 },
      { x: 2542, y: 4555 },
    ],
    24, 135, 7
  ),
};

function generateReturnHistogram(minR, maxR, stdR, peakDensity, bins = 36) {
  const data = [];
  const step = (maxR - minR) / bins;
  for (let i = 0; i < bins; i++) {
    const center = minR + (i + 0.5) * step;
    const z = Math.abs(center) / stdR;
    const kde = peakDensity * Math.exp(-0.5 * Math.pow(z, 1.45));
    const barJitter = 0.88 + 0.22 * Math.abs(Math.sin(i * 2.3));
    const density = center < minR + step * 2 || center > maxR - step * 2 ? peakDensity * 0.015 : kde * barJitter;
    data.push({
      bin: Number(center.toFixed(4)),
      density: Number(density.toFixed(1)),
      kde: Number(kde.toFixed(1)),
    });
  }
  return data;
}

const RETURN_HISTOGRAMS = {
  FBMKLCI: generateReturnHistogram(-0.0526, 0.0685, 0.0071, 430),
  GOLD: generateReturnHistogram(-0.1139, 0.0607, 0.0113, 415),
  BITCOIN: generateReturnHistogram(-0.4974, 1.0163, 0.0367, 1920),
  ABF: generateReturnHistogram(-0.0739, 0.1356, 0.0048, 3150),
  MAYBANK: generateReturnHistogram(-0.0686, 0.0556, 0.0075, 425),
  TENAGA: generateReturnHistogram(-0.0600, 0.0921, 0.0112, 540),
  FCPO: generateReturnHistogram(-0.1002, 0.1091, 0.0182, 305),
};

const CUMULATIVE_BASE1_DATA = (() => {
  const milestones = [
    { x: 0, FBMKLCI: 1.00, GOLD: 1.00, BITCOIN: 1.00, ABF: 1.00, MAYBANK: 1.45, TENAGA: 1.02, FCPO: 1.00 },
    { x: 250, FBMKLCI: 1.05, GOLD: 1.21, BITCOIN: 0.45, ABF: 1.08, MAYBANK: 1.18, TENAGA: 1.11, FCPO: 1.44 },
    { x: 500, FBMKLCI: 0.99, GOLD: 1.19, BITCOIN: 1.18, ABF: 1.07, MAYBANK: 1.30, TENAGA: 1.21, FCPO: 1.08 },
    { x: 750, FBMKLCI: 0.86, GOLD: 1.38, BITCOIN: 0.72, ABF: 1.03, MAYBANK: 1.03, TENAGA: 1.04, FCPO: 0.81 },
    { x: 1000, FBMKLCI: 0.91, GOLD: 1.72, BITCOIN: 1.65, ABF: 0.98, MAYBANK: 0.98, TENAGA: 0.84, FCPO: 1.12 },
    { x: 1150, FBMKLCI: 0.95, GOLD: 1.68, BITCOIN: 7.25, ABF: 1.04, MAYBANK: 1.08, TENAGA: 0.74, FCPO: 1.25 },
    { x: 1260, FBMKLCI: 0.96, GOLD: 1.62, BITCOIN: 3.35, ABF: 1.08, MAYBANK: 1.02, TENAGA: 0.71, FCPO: 1.68 },
    { x: 1380, FBMKLCI: 0.98, GOLD: 1.81, BITCOIN: 7.05, ABF: 1.07, MAYBANK: 1.00, TENAGA: 0.75, FCPO: 2.15 },
    { x: 1525, FBMKLCI: 0.92, GOLD: 1.64, BITCOIN: 4.85, ABF: 1.15, MAYBANK: 0.94, TENAGA: 0.68, FCPO: 3.55 },
    { x: 1620, FBMKLCI: 0.78, GOLD: 1.58, BITCOIN: 2.15, ABF: 1.12, MAYBANK: 0.72, TENAGA: 0.62, FCPO: 1.62 },
    { x: 1850, FBMKLCI: 0.95, GOLD: 1.88, BITCOIN: 2.45, ABF: 1.05, MAYBANK: 0.93, TENAGA: 0.72, FCPO: 1.65 },
    { x: 2050, FBMKLCI: 1.12, GOLD: 2.58, BITCOIN: 3.45, ABF: 1.01, MAYBANK: 0.96, TENAGA: 1.09, FCPO: 1.75 },
    { x: 2225, FBMKLCI: 1.06, GOLD: 4.92, BITCOIN: 8.75, ABF: 0.97, MAYBANK: 1.00, TENAGA: 1.06, FCPO: 2.28 },
    { x: 2379, FBMKLCI: 0.99, GOLD: 3.92, BITCOIN: 6.45, ABF: 0.95, MAYBANK: null, TENAGA: 1.01, FCPO: 1.78 },
    { x: 2542, FBMKLCI: null, GOLD: null, BITCOIN: 12.15, ABF: 0.92, MAYBANK: null, TENAGA: 1.08, FCPO: 2.02 },
    { x: 2634, FBMKLCI: null, GOLD: null, BITCOIN: 9.25, ABF: 0.91, MAYBANK: null, TENAGA: 0.98, FCPO: null },
    { x: 2790, FBMKLCI: null, GOLD: null, BITCOIN: 13.28, ABF: null, MAYBANK: null, TENAGA: null, FCPO: null },
    { x: 2940, FBMKLCI: null, GOLD: null, BITCOIN: 6.42, ABF: null, MAYBANK: null, TENAGA: null, FCPO: null },
    { x: 3150, FBMKLCI: null, GOLD: null, BITCOIN: 8.85, ABF: null, MAYBANK: null, TENAGA: null, FCPO: null },
  ];

  const series = [];
  for (let i = 0; i < milestones.length - 1; i++) {
    const a = milestones[i];
    const b = milestones[i + 1];
    const steps = Math.max(1, Math.round((b.x - a.x) / 30));
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const x = Math.round(a.x + t * (b.x - a.x));
      const pt = { x };
      ASSETS.forEach((asset) => {
        if (a[asset] !== null && b[asset] !== null) {
          const jitter = asset === 'BITCOIN' ? Math.sin(x * 0.31) * 0.28 : Math.sin(x * 0.27) * 0.03;
          pt[asset] = Number(Math.max(0.35, a[asset] + t * (b[asset] - a[asset]) + jitter).toFixed(3));
        } else {
          pt[asset] = null;
        }
      });
      series.push(pt);
    }
  }
  series.push(milestones[milestones.length - 1]);
  return series;
})();

const TRAINING_CURVES = {
  FBMKLCI: [
    { date: '2017-01', price: 1645, strat: 1.000, bench: 1.000, dd: 0.0 },
    { date: '2017-06', price: 1775, strat: 1.000, bench: 1.079, dd: 0.0 },
    { date: '2017-10', price: 1748, buy: 1748, strat: 0.998, bench: 1.063, dd: -0.2 },
    { date: '2017-11', price: 1720, sell: 1720, strat: 0.981, bench: 1.046, dd: -1.9 },
    { date: '2018-01', price: 1848, buy: 1848, strat: 0.995, bench: 1.123, dd: -0.5 },
    { date: '2018-04', price: 1885, strat: 1.012, bench: 1.146, dd: 0.0 },
    { date: '2018-06', price: 1682, sell: 1682, strat: 0.898, bench: 1.022, dd: -11.3 },
    { date: '2019-06', price: 1672, strat: 0.898, bench: 1.016, dd: -11.3 },
    { date: '2020-03', price: 1220, strat: 0.898, bench: 0.742, dd: -11.3 },
    { date: '2020-07', price: 1605, buy: 1605, strat: 0.896, bench: 0.976, dd: -11.5 },
    { date: '2020-12', price: 1680, strat: 0.948, bench: 1.021, dd: -6.3 },
    { date: '2021-07', price: 1528, sell: 1528, strat: 0.862, bench: 0.929, dd: -14.8 },
    { date: '2022-03', price: 1598, buy: 1598, strat: 0.860, bench: 0.971, dd: -15.0 },
    { date: '2022-06', price: 1432, sell: 1432, strat: 0.779, bench: 0.870, dd: -23.0 },
    { date: '2023-02', price: 1476, buy: 1476, strat: 0.777, bench: 0.897, dd: -23.2 },
    { date: '2023-04', price: 1398, sell: 1398, strat: 0.736, bench: 0.850, dd: -27.3 },
    { date: '2023-09', price: 1458, buy: 1458, strat: 0.714, bench: 0.886, dd: -29.45 },
    { date: '2024-07', price: 1675, strat: 0.844, bench: 1.018, dd: -16.6 },
    { date: '2024-12', price: 1642, strat: 0.8275, bench: 1.0022, dd: -18.2 },
  ],
  GOLD: [
    { date: '2016-01', price: 1080, strat: 1.000, bench: 1.000, dd: 0.0 },
    { date: '2016-09', price: 1340, strat: 1.000, bench: 1.241, dd: 0.0 },
    { date: '2016-10', price: 1265, buy: 1265, strat: 0.998, bench: 1.171, dd: -0.2 },
    { date: '2016-12', price: 1205, sell: 1205, strat: 0.959, bench: 1.116, dd: -7.7 },
    { date: '2017-06', price: 1278, buy: 1278, strat: 0.957, bench: 1.183, dd: -7.9 },
    { date: '2018-02', price: 1350, strat: 1.025, bench: 1.250, dd: -1.3 },
    { date: '2018-07', price: 1245, sell: 1245, strat: 0.937, bench: 1.153, dd: -9.8 },
    { date: '2019-02', price: 1322, buy: 1322, strat: 0.935, bench: 1.224, dd: -10.0 },
    { date: '2019-09', price: 1545, strat: 1.095, bench: 1.431, dd: 0.0 },
    { date: '2020-08', price: 2065, strat: 1.472, bench: 1.912, dd: 0.0 },
    { date: '2021-02', price: 1795, sell: 1795, strat: 1.288, bench: 1.662, dd: -12.5 },
    { date: '2021-07', price: 1785, buy: 1785, strat: 1.286, bench: 1.653, dd: -12.6 },
    { date: '2021-08', price: 1740, sell: 1740, strat: 1.245, bench: 1.611, dd: -15.4 },
    { date: '2021-12', price: 1782, buy: 1782, strat: 1.243, bench: 1.650, dd: -15.6 },
    { date: '2022-02', price: 1802, sell: 1802, strat: 1.320, bench: 1.669, dd: -10.3 },
    { date: '2022-03', price: 1872, buy: 1872, strat: 1.355, bench: 1.733, dd: -7.9 },
    { date: '2022-07', price: 1705, sell: 1705, strat: 1.176, bench: 1.579, dd: -20.1 },
    { date: '2023-02', price: 1875, buy: 1875, strat: 1.174, bench: 1.736, dd: -24.59 },
    { date: '2024-03', price: 2185, strat: 1.395, bench: 2.023, dd: -5.2 },
    { date: '2024-10', price: 2785, strat: 1.705, bench: 2.579, dd: 0.0 },
    { date: '2024-12', price: 2624, strat: 1.5969, bench: 2.4301, dd: -6.3 },
  ],
  BITCOIN: [
    { date: '2018-02', price: 41000, strat: 1.00, bench: 1.00, dd: 0.0 },
    { date: '2018-12', price: 15200, strat: 1.00, bench: 0.37, dd: 0.0 },
    { date: '2019-05', price: 22500, buy: 22500, strat: 1.00, bench: 0.55, dd: 0.0 },
    { date: '2019-07', price: 52000, strat: 2.48, bench: 1.27, dd: 0.0 },
    { date: '2019-11', price: 39800, sell: 39800, strat: 1.81, bench: 0.97, dd: -29.0 },
    { date: '2020-02', price: 41500, buy: 41500, strat: 1.81, bench: 1.01, dd: -29.0 },
    { date: '2020-03', price: 23500, sell: 23500, strat: 0.92, bench: 0.57, dd: -63.73 },
    { date: '2020-05', price: 42200, buy: 42200, strat: 1.18, bench: 1.03, dd: -53.2 },
    { date: '2021-04', price: 272000, strat: 8.12, bench: 6.63, dd: 0.0 },
    { date: '2021-06', price: 136000, sell: 136000, strat: 3.76, bench: 3.32, dd: -53.7 },
    { date: '2021-09', price: 204000, buy: 204000, strat: 3.75, bench: 4.98, dd: -53.8 },
    { date: '2021-11', price: 276000, strat: 5.18, bench: 6.73, dd: -36.2 },
    { date: '2022-01', price: 182000, sell: 182000, strat: 3.44, bench: 4.44, dd: -57.6 },
    { date: '2022-11', price: 76000, strat: 3.44, bench: 1.85, dd: -57.6 },
    { date: '2023-02', price: 103000, buy: 103000, strat: 3.43, bench: 2.51, dd: -57.8 },
    { date: '2023-09', price: 124000, sell: 124000, strat: 4.52, bench: 3.02, dd: -44.3 },
    { date: '2023-10', price: 162000, buy: 162000, strat: 4.51, bench: 3.95, dd: -44.5 },
    { date: '2024-03', price: 341000, strat: 9.42, bench: 8.32, dd: 0.0 },
    { date: '2024-08', price: 278000, sell: 278000, strat: 6.78, bench: 6.78, dd: -28.0 },
    { date: '2024-11', price: 396000, buy: 396000, strat: 6.77, bench: 9.66, dd: -28.1 },
    { date: '2024-12', price: 422000, strat: 7.6800, bench: 10.7769, dd: -18.5 },
  ],
  ABF: [
    { date: '2016-01', price: 1.058, strat: 1.000, bench: 1.000, dd: 0.0 },
    { date: '2016-10', price: 1.122, buy: 1.122, strat: 0.998, bench: 1.060, dd: -0.2 },
    { date: '2016-12', price: 1.088, sell: 1.088, strat: 0.970, bench: 1.028, dd: -4.2 },
    { date: '2017-04', price: 1.109, buy: 1.109, strat: 0.968, bench: 1.048, dd: -3.2 },
    { date: '2018-06', price: 1.153, strat: 1.008, bench: 1.090, dd: 0.0 },
    { date: '2019-03', price: 1.172, sell: 1.172, strat: 1.012, bench: 1.108, dd: -2.6 },
    { date: '2019-05', price: 1.178, buy: 1.178, strat: 1.021, bench: 1.113, dd: -1.7 },
    { date: '2020-03', price: 1.340, strat: 1.112, bench: 1.266, dd: -11.2 },
    { date: '2020-08', price: 1.268, strat: 1.098, bench: 1.198, dd: -1.3 },
    { date: '2021-01', price: 1.233, sell: 1.233, strat: 1.066, bench: 1.165, dd: -8.2 },
    { date: '2022-05', price: 1.128, strat: 1.066, bench: 1.066, dd: -8.2 },
    { date: '2022-09', price: 1.150, buy: 1.150, strat: 1.044, bench: 1.087, dd: -10.1 },
    { date: '2022-11', price: 1.152, sell: 1.152, strat: 1.043, bench: 1.089, dd: -10.2 },
    { date: '2022-12', price: 1.188, buy: 1.188, strat: 1.010, bench: 1.123, dd: -13.15 },
    { date: '2024-08', price: 1.262, strat: 1.107, bench: 1.193, dd: -4.7 },
    { date: '2024-10', price: 1.226, sell: 1.226, strat: 1.072, bench: 1.159, dd: -7.7 },
    { date: '2024-12', price: 1.223, strat: 1.0718, bench: 1.1503, dd: -7.7 },
  ],
  MAYBANK: [
    { date: '2017-11', price: 0.752, strat: 1.000, bench: 1.000, dd: 0.0 },
    { date: '2018-04', price: 0.806, strat: 1.000, bench: 1.072, dd: 0.0 },
    { date: '2019-08', price: 0.742, buy: 0.742, strat: 0.998, bench: 0.987, dd: -0.2 },
    { date: '2019-11', price: 0.708, sell: 0.708, strat: 0.950, bench: 0.941, dd: -6.0 },
    { date: '2020-03', price: 0.522, strat: 0.950, bench: 0.694, dd: -5.0 },
    { date: '2020-09', price: 0.722, buy: 0.722, strat: 0.948, bench: 0.960, dd: -5.2 },
    { date: '2021-05', price: 0.818, strat: 1.085, bench: 1.088, dd: 0.0 },
    { date: '2022-02', price: 0.788, sell: 0.788, strat: 1.048, bench: 1.048, dd: -5.1 },
    { date: '2023-02', price: 0.770, buy: 0.770, strat: 1.046, bench: 1.024, dd: -5.3 },
    { date: '2023-07', price: 0.756, sell: 0.756, strat: 1.012, bench: 1.005, dd: -8.8 },
    { date: '2023-08', price: 0.772, buy: 0.772, strat: 1.024, bench: 1.027, dd: -7.7 },
    { date: '2024-06', price: 0.986, strat: 1.298, bench: 1.311, dd: 0.0 },
    { date: '2024-08', price: 0.880, strat: 1.158, bench: 1.170, dd: -10.85 },
    { date: '2024-11', price: 0.918, sell: 0.918, strat: 1.204, bench: 1.221, dd: -7.2 },
    { date: '2024-12', price: 0.943, strat: 1.2034, bench: 1.2522, dd: -7.2 },
  ],
  TENAGA: [
    { date: '2016-01', price: 13.25, strat: 1.000, bench: 1.000, dd: 0.0 },
    { date: '2016-10', price: 14.32, buy: 14.32, strat: 0.998, bench: 1.081, dd: -0.2 },
    { date: '2016-12', price: 13.78, sell: 13.78, strat: 0.952, bench: 1.040, dd: -4.9 },
    { date: '2017-07', price: 14.12, buy: 14.12, strat: 0.950, bench: 1.066, dd: -5.1 },
    { date: '2018-04', price: 16.18, strat: 1.092, bench: 1.221, dd: 0.0 },
    { date: '2018-07', price: 13.68, sell: 13.68, strat: 0.928, bench: 1.032, dd: -15.0 },
    { date: '2018-10', price: 15.45, buy: 15.45, strat: 0.926, bench: 1.166, dd: -15.2 },
    { date: '2018-11', price: 14.05, sell: 14.05, strat: 0.834, bench: 1.060, dd: -23.7 },
    { date: '2019-08', price: 13.88, buy: 13.88, strat: 0.832, bench: 1.048, dd: -23.9 },
    { date: '2020-02', price: 12.78, sell: 12.78, strat: 0.772, bench: 0.965, dd: -29.3 },
    { date: '2021-05', price: 9.88, buy: 9.88, strat: 0.770, bench: 0.746, dd: -29.5 },
    { date: '2021-06', price: 9.95, sell: 9.95, strat: 0.769, bench: 0.751, dd: -29.6 },
    { date: '2021-10', price: 9.72, buy: 9.72, strat: 0.767, bench: 0.734, dd: -29.8 },
    { date: '2021-11', price: 9.64, sell: 9.64, strat: 0.759, bench: 0.728, dd: -30.5 },
    { date: '2022-07', price: 7.92, strat: 0.759, bench: 0.598, dd: -30.5 },
    { date: '2023-01', price: 9.28, buy: 9.28, strat: 0.757, bench: 0.700, dd: -30.7 },
    { date: '2023-05', price: 8.85, strat: 0.723, bench: 0.668, dd: -33.85 },
    { date: '2024-09', price: 14.95, strat: 1.232, bench: 1.128, dd: 0.0 },
    { date: '2024-12', price: 14.92, strat: 1.2239, bench: 1.1227, dd: -0.7 },
  ],
  FCPO: [
    { date: '2016-01', price: 2280, strat: 1.000, bench: 1.000, dd: 0.0 },
    { date: '2016-10', price: 2790, buy: 2790, strat: 0.998, bench: 1.224, dd: -0.2 },
    { date: '2017-02', price: 3290, strat: 1.188, bench: 1.443, dd: 0.0 },
    { date: '2017-05', price: 2720, sell: 2720, strat: 0.972, bench: 1.193, dd: -18.7 },
    { date: '2018-11', price: 1795, strat: 0.972, bench: 0.787, dd: -18.7 },
    { date: '2019-09', price: 2120, buy: 2120, strat: 0.970, bench: 0.930, dd: -18.9 },
    { date: '2020-01', price: 3120, strat: 1.438, bench: 1.368, dd: 0.0 },
    { date: '2020-05', price: 2160, sell: 2160, strat: 0.974, bench: 0.947, dd: -32.4 },
    { date: '2020-08', price: 2860, buy: 2860, strat: 0.972, bench: 1.254, dd: -36.2 },
    { date: '2022-03', price: 8140, strat: 2.760, bench: 3.570, dd: 0.0 },
    { date: '2022-07', price: 3920, sell: 3920, strat: 1.278, bench: 1.719, dd: -53.7 },
    { date: '2023-04', price: 4320, buy: 4320, strat: 1.276, bench: 1.895, dd: -53.8 },
    { date: '2023-06', price: 3420, sell: 3420, strat: 1.002, bench: 1.500, dd: -63.7 },
    { date: '2024-02', price: 3940, buy: 3940, strat: 0.998, bench: 1.728, dd: -64.27 },
    { date: '2024-09', price: 3990, sell: 3990, strat: 1.005, bench: 1.750, dd: -63.5 },
    { date: '2024-10', price: 4160, buy: 4160, strat: 1.003, bench: 1.825, dd: -63.6 },
    { date: '2024-12', price: 4860, strat: 1.1681, bench: 2.1184, dd: -57.6 },
  ],
};

const FORWARD_CURVES = {
  FBMKLCI: [
    { date: '2026-01', price: 1670, strat: 1.000, bench: 1.000, dd: 0.0 },
    { date: '2026-01-28', price: 1771, strat: 1.000, bench: 1.060, dd: 0.0 },
    { date: '2026-02-22', price: 1758, strat: 1.000, bench: 1.053, dd: 0.0 },
    { date: '2026-03-10', price: 1674, strat: 1.000, bench: 1.002, dd: 0.0 },
    { date: '2026-04-06', price: 1677, strat: 1.000, bench: 1.004, dd: 0.0 },
    { date: '2026-05-06', price: 1759, strat: 1.000, bench: 1.053, dd: 0.0 },
    { date: '2026-06-03', price: 1673, strat: 1.000, bench: 1.002, dd: 0.0 },
    { date: '2026-07-01', price: 1657, strat: 1.000, bench: 0.992, dd: 0.0 },
    { date: '2026-08-05', price: 1748, strat: 1.000, bench: 1.047, dd: 0.0 },
    { date: '2026-08-26', price: 1748, strat: 1.000, bench: 1.047, dd: 0.0 },
    { date: '2026-09-30', price: 1644, strat: 1.000, bench: 0.9826, dd: 0.0 },
  ],
  GOLD: [
    { date: '2026-01', price: 4360, strat: 1.000, bench: 1.000, dd: 0.0 },
    { date: '2026-01-29', price: 5355, strat: 1.000, bench: 1.228, dd: 0.0 },
    { date: '2026-03-02', price: 5310, strat: 1.000, bench: 1.218, dd: 0.0 },
    { date: '2026-03-25', price: 4395, strat: 1.000, bench: 1.008, dd: 0.0 },
    { date: '2026-04-16', price: 4880, strat: 1.000, bench: 1.119, dd: 0.0 },
    { date: '2026-05-08', price: 4730, strat: 1.000, bench: 1.085, dd: 0.0 },
    { date: '2026-06-24', price: 4008, strat: 1.000, bench: 0.919, dd: 0.0 },
    { date: '2026-07-16', price: 3995, strat: 1.000, bench: 0.916, dd: 0.0 },
    { date: '2026-08-25', price: 4695, strat: 1.000, bench: 1.077, dd: 0.0 },
    { date: '2026-09-30', price: 4185, strat: 1.000, bench: 0.9580, dd: 0.0 },
  ],
  BITCOIN: [
    { date: '2026-01', price: 361000, strat: 1.000, bench: 1.000, dd: 0.0 },
    { date: '2026-01-14', price: 390500, strat: 1.000, bench: 1.082, dd: 0.0 },
    { date: '2026-02-05', price: 251500, strat: 1.000, bench: 0.697, dd: 0.0 },
    { date: '2026-02-24', price: 250500, strat: 1.000, bench: 0.694, dd: 0.0 },
    { date: '2026-03-16', price: 294000, strat: 1.000, bench: 0.814, dd: 0.0 },
    { date: '2026-05-10', price: 321000, strat: 1.000, bench: 0.889, dd: 0.0 },
    { date: '2026-06-05', price: 248500, strat: 1.000, bench: 0.688, dd: 0.0 },
    { date: '2026-06-29', price: 240500, strat: 1.000, bench: 0.666, dd: 0.0 },
    { date: '2026-08-20', price: 312000, strat: 1.000, bench: 0.864, dd: 0.0 },
    { date: '2026-09-05', price: 322000, buy: 322000, strat: 0.998, bench: 0.892, dd: -0.2 },
    { date: '2026-09-14', price: 309500, strat: 0.958, bench: 0.857, dd: -4.46 },
    { date: '2026-09-21', price: 348500, strat: 1.080, bench: 0.965, dd: 0.0 },
    { date: '2026-09-30', price: 342302, strat: 1.0615, bench: 0.9455, dd: -1.8 },
  ],
  ABF: [
    { date: '2026-01', price: 1.233, strat: 1.000, bench: 1.000, dd: 0.0 },
    { date: '2026-01-10', price: 1.222, strat: 1.000, bench: 0.991, dd: 0.0 },
    { date: '2026-03-02', price: 1.238, strat: 1.000, bench: 1.004, dd: 0.0 },
    { date: '2026-03-08', price: 1.202, strat: 1.000, bench: 0.975, dd: 0.0 },
    { date: '2026-04-06', price: 1.198, strat: 1.000, bench: 0.972, dd: 0.0 },
    { date: '2026-04-28', price: 1.230, strat: 1.000, bench: 0.998, dd: 0.0 },
    { date: '2026-06-15', price: 1.218, strat: 1.000, bench: 0.988, dd: 0.0 },
    { date: '2026-08-18', price: 1.217, strat: 1.000, bench: 0.987, dd: 0.0 },
    { date: '2026-09-16', price: 1.162, strat: 1.000, bench: 0.942, dd: 0.0 },
    { date: '2026-09-30', price: 1.175, strat: 1.000, bench: 0.9511, dd: 0.0 },
  ],
  MAYBANK: [
    { date: '2026-01', price: 0.948, strat: 1.000, bench: 1.000, dd: 0.0 },
    { date: '2026-01-21', price: 0.967, strat: 1.000, bench: 1.020, dd: 0.0 },
    { date: '2026-03-16', price: 0.864, strat: 1.000, bench: 0.911, dd: 0.0 },
    { date: '2026-04-14', price: 0.882, strat: 1.000, bench: 0.930, dd: 0.0 },
    { date: '2026-05-19', price: 0.964, strat: 1.000, bench: 1.017, dd: 0.0 },
    { date: '2026-06-25', price: 1.023, strat: 1.000, bench: 1.079, dd: 0.0 },
    { date: '2026-07-02', price: 0.962, strat: 1.000, bench: 1.015, dd: 0.0 },
    { date: '2026-08-18', price: 1.043, strat: 1.000, bench: 1.100, dd: 0.0 },
    { date: '2026-09-30', price: 1.097, strat: 1.000, bench: 1.1549, dd: 0.0 },
  ],
  TENAGA: [
    { date: '2026-01', price: 13.78, strat: 1.000, bench: 1.000, dd: 0.0 },
    { date: '2026-02-17', price: 14.42, strat: 1.000, bench: 1.046, dd: 0.0 },
    { date: '2026-03-09', price: 13.84, strat: 1.000, bench: 1.004, dd: 0.0 },
    { date: '2026-05-07', price: 14.81, strat: 1.000, bench: 1.075, dd: 0.0 },
    { date: '2026-06-04', price: 14.08, strat: 1.000, bench: 1.022, dd: 0.0 },
    { date: '2026-07-28', price: 14.66, strat: 1.000, bench: 1.064, dd: 0.0 },
    { date: '2026-08-25', price: 14.30, strat: 1.000, bench: 1.038, dd: 0.0 },
    { date: '2026-09-28', price: 12.72, strat: 1.000, bench: 0.923, dd: 0.0 },
    { date: '2026-09-30', price: 12.95, strat: 1.000, bench: 0.9386, dd: 0.0 },
  ],
  FCPO: [
    { date: '2026-01', price: 3990, strat: 1.000, bench: 1.000, dd: 0.0 },
    { date: '2026-01-28', price: 4318, strat: 1.000, bench: 1.082, dd: 0.0 },
    { date: '2026-02-16', price: 4015, strat: 1.000, bench: 1.006, dd: 0.0 },
    { date: '2026-04-02', price: 4838, strat: 1.000, bench: 1.212, dd: 0.0 },
    { date: '2026-05-14', price: 4392, strat: 1.000, bench: 1.101, dd: 0.0 },
    { date: '2026-06-22', price: 4655, strat: 1.000, bench: 1.167, dd: 0.0 },
    { date: '2026-08-20', price: 5018, strat: 1.000, bench: 1.258, dd: 0.0 },
    { date: '2026-09-30', price: 4555, strat: 1.000, bench: 1.1388, dd: 0.0 },
  ],
};

const EQUAL_WEIGHT_TRAJECTORY = (() => {
  const milestones = [
    { obs: 0, val: 10000 },
    { obs: 150, val: 10120 },
    { obs: 300, val: 10040 },
    { obs: 440, val: 10010 },
    { obs: 500, val: 11650 },
    { obs: 600, val: 10850 },
    { obs: 700, val: 11380 },
    { obs: 880, val: 11020 },
    { obs: 1020, val: 12550 },
    { obs: 1150, val: 14850 },
    { obs: 1250, val: 14050 },
    { obs: 1380, val: 14950 },
    { obs: 1510, val: 15480 },
    { obs: 1620, val: 13980 },
    { obs: 1750, val: 14120 },
    { obs: 1840, val: 13720 },
    { obs: 1980, val: 15750 },
    { obs: 2120, val: 17550 },
    { obs: 2230, val: 19985 },
    { obs: 2350, val: 17850 },
    { obs: 2450, val: 17320 },
    { obs: 2530, val: 18910 },
    { obs: 2630, val: 16210 },
    { obs: 2690, val: 15250 },
    { obs: 2740, val: 17950 },
    { obs: 2800, val: 18280 },
    { obs: 2835, val: 13840 },
    { obs: 3000, val: 13840 },
    { obs: 3120, val: 13840 },
    { obs: 3135, val: 13266 },
    { obs: 3145, val: 14950 },
    { obs: 3149, val: 14704 },
  ];

  const points = [];
  let runningPeak = 10000;
  for (let i = 0; i < milestones.length - 1; i++) {
    const start = milestones[i];
    const end = milestones[i + 1];
    const steps = Math.max(1, Math.round((end.obs - start.obs) / 25));
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const obs = Math.round(start.obs + t * (end.obs - start.obs));
      const isFlat = start.val === end.val;
      const jitter = isFlat ? 0 : Math.sin(obs * 0.37) * 145 + Math.cos(obs * 0.19) * 95;
      const equity = Math.round(Math.max(9850, start.val + t * (end.val - start.val) + jitter));
      runningPeak = Math.max(runningPeak, equity);
      const dd = Number((((equity - runningPeak) / runningPeak) * 100).toFixed(2));
      points.push({ obs, equity, peak: runningPeak, drawdown: dd });
    }
  }
  const finalEquity = 14704;
  const finalDd = Number((((finalEquity - runningPeak) / runningPeak) * 100).toFixed(2));
  points.push({ obs: 3149, equity: finalEquity, peak: runningPeak, drawdown: finalDd });
  return points;
})();

// ============================================================================
// 3. CUSTOM MATPLOTLIB-ACCURATE CHART COMPONENTS & UI PRIMITIVES
// ============================================================================

const BuyMarkerDot = (props) => {
  const { cx, cy, payload } = props;
  if (!payload || payload.buy === undefined || payload.buy === null || cx === undefined || cy === undefined) return null;
  return <polygon points={`${cx},${cy - 7} ${cx - 6},${cy + 5} ${cx + 6},${cy + 5}`} fill="#15803d" stroke="#ffffff" strokeWidth={1} />;
};

const SellMarkerDot = (props) => {
  const { cx, cy, payload } = props;
  if (!payload || payload.sell === undefined || payload.sell === null || cx === undefined || cy === undefined) return null;
  return <polygon points={`${cx},${cy + 7} ${cx - 6},${cy - 5} ${cx + 6},${cy - 5}`} fill="#dc2626" stroke="#ffffff" strokeWidth={1} />;
};

const ColabConsoleBlock = ({ title, code }) => (
  <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950 text-slate-100 shadow-xs">
    <div className="px-3.5 py-1.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-[11px] font-mono text-slate-400">
      <span className="inline-flex items-center gap-1.5">
        <Terminal className="w-3.5 h-3.5 text-emerald-400" />
        {title}
      </span>
      <span className="text-slate-500">stdout</span>
    </div>
    <pre className="p-3.5 text-xs font-mono leading-relaxed overflow-x-auto text-emerald-300/95 whitespace-pre">
      {code}
    </pre>
  </div>
);

const PriceSignalsPlot = ({ data, title, height = 210 }) => (
  <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-xs">
    <div className="flex items-center justify-between gap-2 mb-2">
      <h4 className="text-xs font-bold text-slate-900 truncate">{title}</h4>
      <div className="flex items-center gap-2.5 text-[10px] font-medium shrink-0">
        <span className="inline-flex items-center gap-1 text-slate-800"><span className="w-2.5 h-0.5 bg-slate-900 inline-block" /> Price</span>
        <span className="inline-flex items-center gap-0.5 text-emerald-700">▲ BUY</span>
        <span className="inline-flex items-center gap-0.5 text-rose-600">▼ SELL</span>
      </div>
    </div>
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 10, left: 0, bottom: 2 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#475569' }} minTickGap={22} />
          <YAxis domain={['auto', 'auto']} tick={{ fontSize: 10, fill: '#475569' }} width={52} />
          <Tooltip
            contentStyle={{ backgroundColor: '#fff', borderColor: '#cbd5e1', borderRadius: '8px', fontSize: '11px' }}
            formatter={(value, name) => (value !== null && value !== undefined ? [Number(value).toLocaleString(undefined, { maximumFractionDigits: 3 }), name] : [])}
          />
          <Line type="monotone" dataKey="price" name="Price" stroke="#0f172a" strokeWidth={1.6} dot={false} isAnimationActive={false} />
          <Line type="monotone" dataKey="buy" name="BUY Signal" stroke="none" dot={<BuyMarkerDot />} activeDot={false} isAnimationActive={false} />
          <Line type="monotone" dataKey="sell" name="SELL Signal" stroke="none" dot={<SellMarkerDot />} activeDot={false} isAnimationActive={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  </div>
);

const GrowthComparisonPlot = ({ data, title, height = 210 }) => (
  <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-xs">
    <div className="flex items-center justify-between gap-2 mb-2">
      <h4 className="text-xs font-bold text-slate-900 truncate">{title}</h4>
      <div className="flex items-center gap-2.5 text-[10px] font-medium shrink-0">
        <span className="inline-flex items-center gap-1 text-blue-700"><span className="w-2.5 h-0.5 bg-[#1f77b4] inline-block" /> Strategy</span>
        <span className="inline-flex items-center gap-1 text-orange-600"><span className="w-2.5 h-0.5 border-t-2 border-dashed border-[#ff7f0e] inline-block" /> Buy &amp; Hold</span>
      </div>
    </div>
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 10, left: 0, bottom: 2 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#475569' }} minTickGap={22} />
          <YAxis domain={['auto', 'auto']} tick={{ fontSize: 10, fill: '#475569' }} width={44} />
          <ReferenceLine y={1} stroke="#cbd5e1" strokeDasharray="2 2" />
          <Tooltip
            contentStyle={{ backgroundColor: '#fff', borderColor: '#cbd5e1', borderRadius: '8px', fontSize: '11px' }}
            formatter={(value, name) => [`${Number(value).toFixed(4)}x`, name]}
          />
          <Line type="monotone" dataKey="strat" name="Strategy" stroke="#1f77b4" strokeWidth={1.8} dot={false} isAnimationActive={false} />
          <Line type="monotone" dataKey="bench" name="Buy & Hold" stroke="#ff7f0e" strokeWidth={1.7} strokeDasharray="5 4" dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  </div>
);

const DrawdownCurvePlot = ({ data, title, height = 210, isFlatZero = false }) => {
  const gradId = `dd-grad-${title.replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-xs">
      <div className="flex items-center justify-between gap-2 mb-2">
        <h4 className="text-xs font-bold text-slate-900 truncate">{title}</h4>
        <span className="text-[10px] font-mono font-semibold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded shrink-0">
          Min: {Math.min(...data.map((d) => d.dd)).toFixed(2)}%
        </span>
      </div>
      <div style={{ height }} className="w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 10, left: -4, bottom: 2 }}>
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#ef4444" stopOpacity={0.18} />
                <stop offset="95%" stopColor="#ef4444" stopOpacity={0.42} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#475569' }} minTickGap={22} />
            <YAxis domain={isFlatZero ? [-0.05, 0.05] : ['auto', 0]} tick={{ fontSize: 10, fill: '#475569' }} unit="%" width={48} />
            <ReferenceLine y={0} stroke="#64748b" />
            <Tooltip
              contentStyle={{ backgroundColor: '#fff', borderColor: '#cbd5e1', borderRadius: '8px', fontSize: '11px' }}
              formatter={(value) => [`${Number(value).toFixed(2)}%`, 'Drawdown']}
            />
            <Area type="monotone" dataKey="dd" name="Drawdown (%)" stroke="#8b0000" strokeWidth={1.6} fill={`url(#${gradId})`} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

const formatSigned = (val, suffix = '%') => {
  if (val === null || val === undefined || Number.isNaN(val)) return 'N/A';
  const num = Number(val);
  if (num === 0) return `0.00${suffix}`;
  return `${num > 0 ? '+' : ''}${num.toFixed(2)}${suffix}`;
};

const MetricBadge = ({ value, suffix = '%' }) => {
  const num = Number(value);
  if (num === 0) {
    return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-slate-100 text-slate-600">0.00{suffix}</span>;
  }
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${
        num > 0
          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
          : 'bg-rose-50 text-rose-700 border border-rose-200/70'
      }`}
    >
      {num > 0 ? `+${num.toFixed(2)}` : num.toFixed(2)}
      {suffix}
    </span>
  );
};

const StrategyPill = ({ strategy }) => {
  const styles = {
    Human: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    AI: 'bg-purple-50 text-purple-700 border-purple-200',
    Benchmark: 'bg-amber-50 text-amber-800 border-amber-200',
  };
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${styles[strategy] || 'bg-slate-100 text-slate-700'}`}>
      {strategy === 'Human' && <User className="w-3 h-3" />}
      {strategy === 'AI' && <Cpu className="w-3 h-3" />}
      {strategy === 'Benchmark' && <Shield className="w-3 h-3" />}
      {strategy}
    </span>
  );
};

const PeriodBadge = ({ period }) => {
  const styles = {
    Training: 'bg-slate-100 text-slate-700',
    Validation: 'bg-sky-50 text-sky-700 border border-sky-200',
    Forward: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${styles[period] || 'bg-slate-100 text-slate-600'}`}>
      {period === 'Forward' ? 'Forward (2026)' : period === 'Validation' ? 'Validation (2025)' : 'Training (16–24)'}
    </span>
  );
};

// ============================================================================
// 4. REUSABLE NOTEBOOK SECTION BLOCKS (PARTS 1 THROUGH 10 + FINAL CELL 101)
// ============================================================================

const SectionPart1 = () => (
  <section id="part-1" className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-5">
    <div className="border-b border-slate-100 pb-3">
      <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">Pages 2–9</span>
      <h2 className="text-lg font-extrabold text-slate-900">PART 1: DATA LOADING, VERIFICATION AND CLEANING</h2>
      <p className="text-xs text-slate-500 mt-0.5">
        Source: Investing.com daily historical data (1 Jan 2016 – 30 Sep 2026) | Constants: INITIAL_CAPITAL = 10000, RISK_FREE_RATE = 0.03, TRANSACTION_COST = 0.002
      </p>
    </div>

    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      <div className="xl:col-span-5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">Part 1.1: Data Loading Stdout</h3>
        <ColabConsoleBlock title="In [1]: PART 1.1 DATA LOADING" code={PART_1_1_STDOUT} />
      </div>

      <div className="xl:col-span-7">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">Parts 1.2 &amp; 1.3: Dataset Verification &amp; Cleaning Summary</h3>
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase tracking-wider">
                <th className="py-2 px-3 font-semibold">Dataset Name</th>
                <th className="py-2 px-3 font-semibold text-right">Raw Size</th>
                <th className="py-2 px-3 font-semibold text-right">Cleaned Rows</th>
                <th className="py-2 px-3 font-semibold">Exact Verified Columns</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {PART_1_2_VERIFICATION.map((d) => (
                <tr key={d.asset} className="hover:bg-slate-50">
                  <td className="py-2 px-3 font-bold text-slate-900 align-top">{d.asset}</td>
                  <td className="py-2 px-3 text-right font-mono text-slate-700 align-top whitespace-nowrap">
                    {d.rows} × {d.cols}
                  </td>
                  <td className="py-2 px-3 text-right font-mono align-top">
                    {d.cleanedRows !== d.rows ? (
                      <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 font-bold border border-amber-200">
                        {d.cleanedRows} (-459 NaN)
                      </span>
                    ) : (
                      <span className="text-emerald-700 font-semibold">{d.cleanedRows}</span>
                    )}
                  </td>
                  <td className="py-2 px-3 font-mono text-[11px] text-slate-600">
                    [{d.columns.map((c) => `'${c}'`).join(', ')}]
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </section>
);

const SectionPart2 = () => {
  const [visibleAssets, setVisibleAssets] = useState(
    ASSETS.reduce((acc, a) => ({ ...acc, [a]: true }), {})
  );
  const toggleAsset = (asset) => setVisibleAssets((prev) => ({ ...prev, [asset]: !prev[asset] }));

  const getCorrelationCellStyle = (val) => {
    if (val === 1) return 'bg-emerald-800 text-white font-bold';
    if (val >= 0.05) return 'bg-emerald-200/80 text-emerald-950 font-semibold';
    if (val > 0) return 'bg-emerald-50 text-emerald-900';
    if (val < -0.02) return 'bg-rose-100 text-rose-900';
    if (val < 0) return 'bg-amber-50/80 text-slate-800';
    return 'bg-slate-50 text-slate-700';
  };

  return (
    <section id="part-2" className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-6">
      <div className="border-b border-slate-100 pb-3">
        <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">Pages 9–21</span>
        <h2 className="text-lg font-extrabold text-slate-900">PART 2: EXPLORATORY DATA ANALYSIS (EDA)</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Part 2.1 Basic Statistical Summary | Part 2.2 Price Trends (7 Charts) | Part 2.3 Return Distributions + KDE (7 Charts) | Part 2.4 Cumulative Return | Part 2.5 Correlation Matrix &amp; Heatmap | Part 2.6 Key Findings
        </p>
      </div>

      {/* Part 2.1 Table */}
      <div>
        <h3 className="text-sm font-bold text-slate-900 mb-2">Part 2.1: Basic Statistical Summary</h3>
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase tracking-wider">
                <th className="py-2.5 px-3 font-semibold">Asset</th>
                <th className="py-2.5 px-3 font-semibold text-right">Count (Days)</th>
                <th className="py-2.5 px-3 font-semibold text-right">Mean Daily Return (%)</th>
                <th className="py-2.5 px-3 font-semibold text-right">Annualized Mean (%)</th>
                <th className="py-2.5 px-3 font-semibold text-right">Std Dev Daily Return (%)</th>
                <th className="py-2.5 px-3 font-semibold text-right">Annualized Volatility (%)</th>
                <th className="py-2.5 px-3 font-semibold text-right">Min Daily Return (%)</th>
                <th className="py-2.5 px-3 font-semibold text-right">Max Daily Return (%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {BASIC_STATS_TABLE.map((r) => (
                <tr key={r.asset} className="hover:bg-slate-50">
                  <td className="py-2 px-3 font-bold text-slate-900">{r.asset}</td>
                  <td className="py-2 px-3 text-right font-mono">{r.count}</td>
                  <td className="py-2 px-3 text-right font-mono text-emerald-700">{r.meanDaily.toFixed(4)}</td>
                  <td className="py-2 px-3 text-right font-mono font-bold text-emerald-700">{r.annMean.toFixed(2)}</td>
                  <td className="py-2 px-3 text-right font-mono">{r.stdDaily.toFixed(4)}</td>
                  <td className="py-2 px-3 text-right font-mono font-bold text-indigo-700">{r.annVol.toFixed(2)}</td>
                  <td className="py-2 px-3 text-right font-mono text-rose-600">{r.minDaily.toFixed(2)}</td>
                  <td className="py-2 px-3 text-right font-mono text-emerald-600">{r.maxDaily.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Part 2.2: Asset Price Visualization (7 Charts) */}
      <div>
        <h3 className="text-sm font-bold text-slate-900 mb-2">Part 2.2: Asset Price Visualization — Price Trend (Full History)</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ASSETS.map((asset) => (
            <div key={asset} className="border border-slate-200 rounded-xl p-3 bg-slate-50/40">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-slate-900">{asset} Price Trend (Full History)</span>
                <span className="text-[10px] font-mono text-slate-500">color="royalblue"</span>
              </div>
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={FULL_HISTORY_PRICES[asset]} margin={{ top: 5, right: 10, left: 0, bottom: 2 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="x" tick={{ fontSize: 10, fill: '#475569' }} />
                    <YAxis domain={['auto', 'auto']} tick={{ fontSize: 10, fill: '#475569' }} width={52} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#fff', borderColor: '#cbd5e1', borderRadius: '8px', fontSize: '11px' }}
                      formatter={(val) => [Number(val).toLocaleString(undefined, { maximumFractionDigits: 3 }), 'Price']}
                      labelFormatter={(x) => `Index: ${x}`}
                    />
                    <Line type="monotone" dataKey="y" stroke="#4169e1" strokeWidth={1.5} dot={false} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Part 2.3: Daily Return Distributions (7 Histograms + KDE) */}
      <div>
        <h3 className="text-sm font-bold text-slate-900 mb-2">Part 2.3: Return &amp; Volatility Analysis — Daily Return Distribution (bins=50, kde=True)</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ASSETS.map((asset) => (
            <div key={asset} className="border border-slate-200 rounded-xl p-3 bg-slate-50/40">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-slate-900">{asset} Daily Return Distribution</span>
                <span className="text-[10px] font-mono text-sky-700">color="skyblue"</span>
              </div>
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={RETURN_HISTOGRAMS[asset]} margin={{ top: 5, right: 10, left: -4, bottom: 2 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="bin" tick={{ fontSize: 10, fill: '#475569' }} minTickGap={22} />
                    <YAxis tick={{ fontSize: 10, fill: '#475569' }} width={46} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#fff', borderColor: '#cbd5e1', borderRadius: '8px', fontSize: '11px' }}
                      formatter={(val, name) => [val, name === 'density' ? 'Density' : 'KDE']}
                      labelFormatter={(bin) => `Return: ${(Number(bin) * 100).toFixed(2)}%`}
                    />
                    <Bar dataKey="density" fill="#87ceeb" stroke="#334155" strokeWidth={0.5} isAnimationActive={false} />
                    <Line type="monotone" dataKey="kde" stroke="#0284c7" strokeWidth={1.6} dot={false} isAnimationActive={false} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Part 2.4 & Part 2.5 */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-6 border border-slate-200 rounded-xl p-4">
          <h3 className="text-sm font-bold text-slate-900 mb-1">Part 2.4: Cumulative Return Comparison (Growth Base = 1)</h3>
          <div className="flex flex-wrap gap-1.5 my-2.5">
            {ASSETS.map((asset) => (
              <button
                key={asset}
                onClick={() => toggleAsset(asset)}
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold border transition ${
                  visibleAssets[asset] ? 'bg-white text-slate-900 border-slate-300' : 'bg-slate-100 text-slate-400 border-slate-200'
                }`}
              >
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: visibleAssets[asset] ? ASSET_COLORS[asset] : '#cbd5e1' }} />
                {asset}
              </button>
            ))}
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={CUMULATIVE_BASE1_DATA} margin={{ top: 8, right: 12, left: -8, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="x" tick={{ fontSize: 10, fill: '#475569' }} />
                <YAxis domain={[0, 14]} tick={{ fontSize: 10, fill: '#475569' }} />
                <ReferenceLine y={1} stroke="#94a3b8" strokeDasharray="3 3" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#fff', borderColor: '#cbd5e1', borderRadius: '8px', fontSize: '11px' }}
                  formatter={(val, name) => (val !== null ? [`${Number(val).toFixed(2)}x`, name] : [])}
                />
                <Legend wrapperStyle={{ fontSize: '10px' }} />
                {ASSETS.map(
                  (asset) =>
                    visibleAssets[asset] && (
                      <Line
                        key={asset}
                        type="monotone"
                        dataKey={asset}
                        stroke={ASSET_COLORS[asset]}
                        strokeWidth={asset === 'BITCOIN' || asset === 'GOLD' ? 2 : 1.4}
                        dot={false}
                        connectNulls={false}
                        isAnimationActive={false}
                      />
                    )
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-6 border border-slate-200 rounded-xl p-4">
          <h3 className="text-sm font-bold text-slate-900 mb-1">Part 2.5: Correlation Matrix (3 Decimals) &amp; Heatmap (2 Decimals)</h3>
          <p className="text-xs text-slate-500 mb-3">Exact Pearson correlation values from Colab table (Page 19) &amp; RdYlGn heatmap (Page 20)</p>
          <div className="overflow-x-auto">
            <table className="w-full text-center border-collapse text-xs font-mono">
              <thead>
                <tr>
                  <th className="p-2 text-left font-sans font-semibold text-slate-500 bg-slate-50 border border-slate-200">Asset</th>
                  {ASSETS.map((col) => (
                    <th key={col} className="p-2 font-sans font-semibold text-slate-700 bg-slate-50 border border-slate-200">{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ASSETS.map((rowAsset) => (
                  <tr key={rowAsset}>
                    <td className="p-2 text-left font-sans font-bold text-slate-900 bg-slate-50 border border-slate-200">{rowAsset}</td>
                    {CORRELATION_MATRIX[rowAsset].map((val, cIdx) => (
                      <td key={`${rowAsset}-${cIdx}`} className={`p-2 border border-slate-200 ${getCorrelationCellStyle(val)}`}>
                        {val === 0 && Object.is(val, -0) ? '-0.000' : val.toFixed(3)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Part 2.6 Key Findings */}
      <div className="bg-slate-50 rounded-xl border border-slate-200 p-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-2">Part 2.6: Key Findings and Interpretation (Pages 20–21)</h3>
        <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-700">
          {PART_2_6_FINDINGS.map((finding, idx) => (
            <li key={idx} className="leading-relaxed">{finding}</li>
          ))}
        </ol>
      </div>
    </section>
  );
};

const SectionPart3And4 = () => (
  <section id="part-3-4" className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-6">
    <div className="border-b border-slate-100 pb-3">
      <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">Pages 21–46</span>
      <h2 className="text-lg font-extrabold text-slate-900">PARTS 3 &amp; 4: STRATEGY DESIGN, AI LOG &amp; BACKTESTING FRAMEWORK</h2>
      <p className="text-xs text-slate-500 mt-0.5">
        Part 3.1.3 Technical Indicator Verification | Parts 3.2–3.4 Strategy Rules | Part 3.5 AI Log | Part 4.1 Data Split | Parts 4.2–4.6 Engine Verification
      </p>
    </div>

    {/* Strategy Cards */}
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="p-4 rounded-xl border border-indigo-200 bg-indigo-50/30">
        <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">Part 3.2: Human Strategy</span>
        <h3 className="text-sm font-bold text-slate-900 mt-1">Moving Average Crossover</h3>
        <p className="text-xs text-slate-600 mt-1">
          Buy (<code className="bg-white px-1 border border-slate-200 rounded">Signal = 1</code>) when <code className="bg-white px-1 border border-slate-200 rounded">MA50 &gt; MA200</code>; Sell (<code className="bg-white px-1 border border-slate-200 rounded">0</code>) when <code className="bg-white px-1 border border-slate-200 rounded">MA50 &lt;= MA200</code>. Executed next trading day with 0.2% transaction cost.
        </p>
      </div>
      <div className="p-4 rounded-xl border border-purple-200 bg-purple-50/30">
        <span className="text-[11px] font-bold uppercase tracking-wider text-purple-700">Part 3.3: AI Strategy</span>
        <h3 className="text-sm font-bold text-slate-900 mt-1">RSI &lt; 35 &amp; MACD &gt; 0</h3>
        <p className="text-xs text-slate-600 mt-1">
          Enters long (<code className="bg-white px-1 border border-slate-200 rounded">Signal = 1</code>) when 14-day RSI indicates oversold (<code className="bg-white px-1 border border-slate-200 rounded">RSI &lt; 35</code>) AND momentum is positive (<code className="bg-white px-1 border border-slate-200 rounded">MACD &gt; 0</code>).
        </p>
      </div>
      <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/30">
        <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800">Part 3.4: Benchmark Strategy</span>
        <h3 className="text-sm font-bold text-slate-900 mt-1">Buy-and-Hold Passive</h3>
        <p className="text-xs text-slate-600 mt-1">
          Constant long exposure (<code className="bg-white px-1 border border-slate-200 rounded">Signal = 1</code>) across each evaluation window as the baseline reference.
        </p>
      </div>
    </div>

    {/* Part 3.1.3 Stdout + BITCOIN Tail Preview */}
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      <div className="xl:col-span-5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">Part 3.1.3: Technical Indicator Verification</h3>
        <ColabConsoleBlock title="PART 3.1.3: TECHNICAL INDICATOR CALCULATION & VERIFICATION" code={PART_3_1_3_STDOUT} />
      </div>

      <div className="xl:col-span-7">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">SAMPLE INDICATOR DATA HEAD (BITCOIN) — .tail() Rows 3145–3149</h3>
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-right border-collapse text-xs font-mono">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-sans uppercase tracking-wider">
                <th className="py-2.5 px-3 text-left font-semibold">Index</th>
                <th className="py-2.5 px-3 font-semibold">Price</th>
                <th className="py-2.5 px-3 font-semibold">MA50</th>
                <th className="py-2.5 px-3 font-semibold">MA200</th>
                <th className="py-2.5 px-3 font-semibold">MACD</th>
                <th className="py-2.5 px-3 font-semibold">RSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {BITCOIN_INDICATOR_TAIL.map((r) => (
                <tr key={r.index} className="hover:bg-slate-50">
                  <td className="py-2 px-3 text-left font-bold text-slate-800">{r.index}</td>
                  <td className="py-2 px-3 font-semibold text-slate-900">{r.price}</td>
                  <td className="py-2 px-3 text-indigo-700">{r.ma50.toFixed(2)}</td>
                  <td className="py-2 px-3 text-slate-700">{r.ma200.toFixed(3)}</td>
                  <td className="py-2 px-3 text-emerald-700">{r.macd.toFixed(6)}</td>
                  <td className="py-2 px-3 text-amber-700">{r.rsi.toFixed(6)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>

    {/* Part 3.5 AI Log + Part 4.1 Data Split & Engine Status */}
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      <div className="xl:col-span-7">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">Part 3.5: AI Log (Pages 31–32)</h3>
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase tracking-wider">
                <th className="py-2 px-2.5 font-semibold">#</th>
                <th className="py-2 px-2.5 font-semibold">Asset</th>
                <th className="py-2 px-2.5 font-semibold">Prompt</th>
                <th className="py-2 px-2.5 font-semibold">AI Suggestion</th>
                <th className="py-2 px-2.5 font-semibold">Modification</th>
                <th className="py-2 px-2.5 font-semibold">Final Strategy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {AI_LOG_TABLE.map((row) => (
                <tr key={row.asset} className="hover:bg-slate-50">
                  <td className="py-2 px-2.5 font-mono text-slate-400">{row.idx}</td>
                  <td className="py-2 px-2.5 font-bold text-slate-900">{row.asset}</td>
                  <td className="py-2 px-2.5 font-mono text-[11px] text-slate-600">{row.prompt}</td>
                  <td className="py-2 px-2.5 text-purple-700 font-medium">{row.aiSuggestion}</td>
                  <td className="py-2 px-2.5 text-slate-600">{row.modification}</td>
                  <td className="py-2 px-2.5 font-bold text-slate-900">{row.finalStrategy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="xl:col-span-5 space-y-4">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">Part 4.1: Data Split Row Counts (Pages 34–35)</h3>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase tracking-wider">
                  <th className="py-2 px-2.5 font-semibold">Asset</th>
                  <th className="py-2 px-2.5 font-semibold text-right">Training</th>
                  <th className="py-2 px-2.5 font-semibold text-right">Validation</th>
                  <th className="py-2 px-2.5 font-semibold text-right">Forward</th>
                  <th className="py-2 px-2.5 font-semibold text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {DATA_SPLIT_TABLE.map((r) => (
                  <tr key={r.asset} className="hover:bg-slate-50">
                    <td className="py-1.5 px-2.5 font-bold text-slate-900">{r.asset}</td>
                    <td className="py-1.5 px-2.5 text-right font-mono">{r.training}</td>
                    <td className="py-1.5 px-2.5 text-right font-mono text-sky-700">{r.validation}</td>
                    <td className="py-1.5 px-2.5 text-right font-mono text-emerald-700">{r.forward}</td>
                    <td className="py-1.5 px-2.5 text-right font-mono font-semibold">{r.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-emerald-50/80 border border-emerald-200 space-y-1.5 text-xs font-mono text-emerald-900">
          <div className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> PART 4.2: ✔ Backtesting Engine Defined Successfully.</div>
          <div className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> PART 4.3: ✔ Performance Metrics Function Defined Successfully.</div>
          <div className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> PART 4.6: ✔ Drawdown Function Defined Successfully.</div>
        </div>
      </div>
    </div>
  </section>
);

const SectionPart5 = () => {
  const [selectedAsset, setSelectedAsset] = useState('ALL');
  const assetsToRender = selectedAsset === 'ALL' ? ASSETS : [selectedAsset];
  const trainingRows = useMemo(() => MASTER_RESULTS.filter((r) => r.period === 'Training'), []);

  return (
    <section id="part-5" className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">Pages 46–65</span>
          <h2 className="text-lg font-extrabold text-slate-900">PART 5: TRAINING RESULTS (2016–2024)</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Part 5.1 Performance Table (21 Rows) | Part 5.2 Price &amp; Trading Signals (7 Charts) | Part 5.3 Cumulative Growth (7 Charts) | Part 5.4 Drawdown Curves (7 Charts) | Part 5.5 Best Training Summary
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setSelectedAsset('ALL')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold ${
              selectedAsset === 'ALL' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Grid className="w-3.5 h-3.5" /> All 7 Assets (21 Plots)
          </button>
          {ASSETS.map((a) => (
            <button
              key={a}
              onClick={() => setSelectedAsset(a)}
              className={`px-2 py-1 rounded-lg text-xs font-semibold ${
                selectedAsset === a ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {a}
            </button>
          ))}
        </div>
      </div>

      {/* Part 5.1 Table */}
      <div>
        <h3 className="text-sm font-bold text-slate-900 mb-2">Part 5.1: Training Performance Results (21 Rows, Pages 50–51)</h3>
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase tracking-wider">
                <th className="py-2 px-3 font-semibold">Row</th>
                <th className="py-2 px-3 font-semibold">Asset</th>
                <th className="py-2 px-3 font-semibold">Strategy</th>
                <th className="py-2 px-3 font-semibold text-right">Return %</th>
                <th className="py-2 px-3 font-semibold text-right">Annual Return %</th>
                <th className="py-2 px-3 font-semibold text-right">Max DD %</th>
                <th className="py-2 px-3 font-semibold text-right">Sharpe</th>
                <th className="py-2 px-3 font-semibold text-right">Win Rate %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {trainingRows.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50">
                  <td className="py-1.5 px-3 font-mono text-slate-400">{row.id}</td>
                  <td className="py-1.5 px-3 font-bold text-slate-900">{row.asset}</td>
                  <td className="py-1.5 px-3"><StrategyPill strategy={row.strategy} /></td>
                  <td className="py-1.5 px-3 text-right font-mono"><MetricBadge value={row.returnPct} /></td>
                  <td className="py-1.5 px-3 text-right font-mono">{formatSigned(row.annualReturnPct)}</td>
                  <td className="py-1.5 px-3 text-right font-mono text-rose-600">{row.maxDdPct.toFixed(2)}%</td>
                  <td className={`py-1.5 px-3 text-right font-mono font-bold ${row.sharpe > 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                    {row.sharpe.toFixed(2)}
                  </td>
                  <td className="py-1.5 px-3 text-right font-mono">{row.winRatePct.toFixed(2)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Parts 5.2, 5.3, 5.4 Charts */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-slate-900">Parts 5.2, 5.3 &amp; 5.4: Training Signals, Cumulative Growth &amp; Drawdown Plots (Pages 53–63)</h3>
        {assetsToRender.map((asset) => (
          <div key={asset} className="bg-slate-50/90 rounded-xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full" style={{ backgroundColor: ASSET_COLORS[asset] }} />
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">{asset} Training (2016–2024)</h4>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
              <PriceSignalsPlot data={TRAINING_CURVES[asset]} title={`Part 5.2: ${asset} Training: Price and Trading Signals`} height={selectedAsset === 'ALL' ? 200 : 270} />
              <GrowthComparisonPlot data={TRAINING_CURVES[asset]} title={`Part 5.3: ${asset} Training: Cumulative Growth`} height={selectedAsset === 'ALL' ? 200 : 270} />
              <DrawdownCurvePlot data={TRAINING_CURVES[asset]} title={`Part 5.4: ${asset} Training: Drawdown Curve`} height={selectedAsset === 'ALL' ? 200 : 270} />
            </div>
          </div>
        ))}
      </div>

      {/* Part 5.5 Table */}
      <div>
        <h3 className="text-sm font-bold text-slate-900 mb-2">Part 5.5: Best Training Strategy &amp; Drawdown Analysis Summary (Pages 64–65)</h3>
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase tracking-wider">
                <th className="py-2 px-3 font-semibold">Row</th>
                <th className="py-2 px-3 font-semibold">Asset</th>
                <th className="py-2 px-3 font-semibold">Best Strategy</th>
                <th className="py-2 px-3 font-semibold text-right">Return %</th>
                <th className="py-2 px-3 font-semibold text-right">Annual Return %</th>
                <th className="py-2 px-3 font-semibold text-right">Sharpe</th>
                <th className="py-2 px-3 font-semibold text-right">Max DD %</th>
                <th className="py-2 px-3 font-semibold text-right">Win Rate %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {PART_5_5_BEST_TRAINING.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50">
                  <td className="py-1.5 px-3 font-mono text-slate-400">{row.id}</td>
                  <td className="py-1.5 px-3 font-bold text-slate-900">{row.asset}</td>
                  <td className="py-1.5 px-3"><StrategyPill strategy={row.strategy} /></td>
                  <td className="py-1.5 px-3 text-right font-mono"><MetricBadge value={row.returnPct} /></td>
                  <td className="py-1.5 px-3 text-right font-mono">{formatSigned(row.annualReturnPct)}</td>
                  <td className={`py-1.5 px-3 text-right font-mono font-bold ${row.sharpe > 0 ? 'text-emerald-700' : 'text-slate-600'}`}>
                    {row.sharpe.toFixed(2)}
                  </td>
                  <td className="py-1.5 px-3 text-right font-mono text-rose-600">{row.maxDdPct.toFixed(2)}%</td>
                  <td className="py-1.5 px-3 text-right font-mono">{row.winRatePct.toFixed(2)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};

const SectionPart6 = () => {
  const validationRows = useMemo(() => MASTER_RESULTS.filter((r) => r.period === 'Validation'), []);
  const chartData = useMemo(() => {
    return ['ABF', 'BITCOIN', 'FBMKLCI', 'FCPO', 'GOLD', 'MAYBANK', 'TENAGA'].map((asset) => {
      const items = validationRows.filter((r) => r.asset === asset);
      return {
        asset,
        Human: items.find((i) => i.strategy === 'Human')?.returnPct ?? 0,
        AI: items.find((i) => i.strategy === 'AI')?.returnPct ?? 0,
        Benchmark: items.find((i) => i.strategy === 'Benchmark')?.returnPct ?? 0,
      };
    });
  }, [validationRows]);

  return (
    <section id="part-6" className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-5">
      <div className="border-b border-slate-100 pb-3">
        <span className="text-[11px] font-bold uppercase tracking-wider text-sky-600">Pages 65–66</span>
        <h2 className="text-lg font-extrabold text-slate-900">PART 6: VALIDATION RESULTS (1 Jan 2025 – 31 Dec 2025)</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Out-of-sample 2025 evaluation across all 7 assets and 3 strategies (exact 21-row notebook table sorted by Asset &amp; Strategy)
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-7 overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase tracking-wider">
                <th className="py-2 px-3 font-semibold">Row</th>
                <th className="py-2 px-3 font-semibold">Asset</th>
                <th className="py-2 px-3 font-semibold">Strategy</th>
                <th className="py-2 px-3 font-semibold text-right">Return %</th>
                <th className="py-2 px-3 font-semibold text-right">Annual Return %</th>
                <th className="py-2 px-3 font-semibold text-right">Max DD %</th>
                <th className="py-2 px-3 font-semibold text-right">Sharpe</th>
                <th className="py-2 px-3 font-semibold text-right">Win Rate %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {validationRows.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50">
                  <td className="py-1.5 px-3 font-mono text-slate-400">{row.id}</td>
                  <td className="py-1.5 px-3 font-bold text-slate-900">{row.asset}</td>
                  <td className="py-1.5 px-3"><StrategyPill strategy={row.strategy} /></td>
                  <td className="py-1.5 px-3 text-right font-mono"><MetricBadge value={row.returnPct} /></td>
                  <td className="py-1.5 px-3 text-right font-mono">{formatSigned(row.annualReturnPct)}</td>
                  <td className="py-1.5 px-3 text-right font-mono text-rose-600">{row.maxDdPct.toFixed(2)}%</td>
                  <td className={`py-1.5 px-3 text-right font-mono font-bold ${row.sharpe > 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                    {row.sharpe.toFixed(2)}
                  </td>
                  <td className="py-1.5 px-3 text-right font-mono">{row.winRatePct.toFixed(2)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="xl:col-span-5 bg-slate-50/60 border border-slate-200 rounded-xl p-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-1">Validation Period (2025) Total Return (%) Comparison</h3>
          <p className="text-[11px] text-slate-500 mb-3">Gold Benchmark (+64.01%) and FBMKLCI Human (+4.05%) lead 2025 performance</p>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 12, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="asset" tick={{ fontSize: 10, fontWeight: 600, fill: '#334155' }} />
                <YAxis tick={{ fontSize: 10, fill: '#475569' }} unit="%" />
                <ReferenceLine y={0} stroke="#64748b" />
                <Tooltip contentStyle={{ backgroundColor: '#fff', borderColor: '#cbd5e1', borderRadius: '8px', fontSize: '11px' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="Human" fill="#4f46e5" radius={[3, 3, 0, 0]} />
                <Bar dataKey="AI" fill="#9333ea" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Benchmark" fill="#f59e0b" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </section>
  );
};

const SectionPart7 = () => {
  const [selectedAsset, setSelectedAsset] = useState('ALL');
  const assetsToRender = selectedAsset === 'ALL' ? ASSETS : [selectedAsset];
  const forwardRows = useMemo(() => MASTER_RESULTS.filter((r) => r.period === 'Forward'), []);

  return (
    <section id="part-7" className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">Pages 67–82</span>
          <h2 className="text-lg font-extrabold text-slate-900">PART 7: FORWARD TEST RESULTS (1 Jan 2026 – 30 Sep 2026)</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Part 7.1 Performance Table (21 Rows) | Part 7.2 Price &amp; Trading Signals (7 Charts) | Part 7.3 Growth Comparison (7 Charts) | Part 7.4 Drawdown Curves (7 Charts) | Part 7.5 Forward Test Findings
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setSelectedAsset('ALL')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold ${
              selectedAsset === 'ALL' ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Grid className="w-3.5 h-3.5" /> All 7 Assets (21 Plots)
          </button>
          {ASSETS.map((a) => (
            <button
              key={a}
              onClick={() => setSelectedAsset(a)}
              className={`px-2 py-1 rounded-lg text-xs font-semibold ${
                selectedAsset === a ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {a}
            </button>
          ))}
        </div>
      </div>

      {/* Part 7.1 Table */}
      <div>
        <h3 className="text-sm font-bold text-slate-900 mb-2">Part 7.1: Forward Test Performance Results (21 Rows, Page 68)</h3>
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase tracking-wider">
                <th className="py-2 px-3 font-semibold">Row</th>
                <th className="py-2 px-3 font-semibold">Asset</th>
                <th className="py-2 px-3 font-semibold">Strategy</th>
                <th className="py-2 px-3 font-semibold text-right">Return %</th>
                <th className="py-2 px-3 font-semibold text-right">Annual Return %</th>
                <th className="py-2 px-3 font-semibold text-right">Sharpe</th>
                <th className="py-2 px-3 font-semibold text-right">Max DD %</th>
                <th className="py-2 px-3 font-semibold text-right">Win Rate %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {forwardRows.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50">
                  <td className="py-1.5 px-3 font-mono text-slate-400">{row.id}</td>
                  <td className="py-1.5 px-3 font-bold text-slate-900">{row.asset}</td>
                  <td className="py-1.5 px-3"><StrategyPill strategy={row.strategy} /></td>
                  <td className="py-1.5 px-3 text-right font-mono"><MetricBadge value={row.returnPct} /></td>
                  <td className="py-1.5 px-3 text-right font-mono">{formatSigned(row.annualReturnPct)}</td>
                  <td className={`py-1.5 px-3 text-right font-mono font-bold ${row.sharpe > 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                    {row.sharpe.toFixed(2)}
                  </td>
                  <td className="py-1.5 px-3 text-right font-mono text-rose-600">{row.maxDdPct.toFixed(2)}%</td>
                  <td className="py-1.5 px-3 text-right font-mono">{row.winRatePct.toFixed(2)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Parts 7.2, 7.3, 7.4 Charts */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-slate-900">Parts 7.2, 7.3 &amp; 7.4: Forward Test 2026 Signals, Growth &amp; Drawdown Plots (Pages 70–80)</h3>
        {assetsToRender.map((asset) => (
          <div key={asset} className="bg-slate-50/90 rounded-xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full" style={{ backgroundColor: ASSET_COLORS[asset] }} />
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">{asset} Forward Test (Jan–Sep 2026)</h4>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
              <PriceSignalsPlot data={FORWARD_CURVES[asset]} title={`Part 7.2: ${asset} Forward Test 2026: Price and Signals`} height={selectedAsset === 'ALL' ? 200 : 270} />
              <GrowthComparisonPlot data={FORWARD_CURVES[asset]} title={`Part 7.3: ${asset} Forward Test 2026: Growth`} height={selectedAsset === 'ALL' ? 200 : 270} />
              <DrawdownCurvePlot data={FORWARD_CURVES[asset]} title={`Part 7.4: ${asset} Forward Test 2026: Drawdown`} height={selectedAsset === 'ALL' ? 200 : 270} isFlatZero={asset !== 'BITCOIN'} />
            </div>
          </div>
        ))}
      </div>

      {/* Part 7.5 Table */}
      <div>
        <h3 className="text-sm font-bold text-slate-900 mb-2">Part 7.5: Forward Test Findings — Best Strategy per Asset (Page 82)</h3>
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase tracking-wider">
                <th className="py-2 px-3 font-semibold">Row</th>
                <th className="py-2 px-3 font-semibold">Asset</th>
                <th className="py-2 px-3 font-semibold">Best Strategy</th>
                <th className="py-2 px-3 font-semibold text-right">Return %</th>
                <th className="py-2 px-3 font-semibold text-right">Annual Return %</th>
                <th className="py-2 px-3 font-semibold text-right">Sharpe</th>
                <th className="py-2 px-3 font-semibold text-right">Max DD %</th>
                <th className="py-2 px-3 font-semibold text-right">Win Rate %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {PART_7_5_BEST_FORWARD.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50">
                  <td className="py-1.5 px-3 font-mono text-slate-400">{row.id}</td>
                  <td className="py-1.5 px-3 font-bold text-slate-900">{row.asset}</td>
                  <td className="py-1.5 px-3"><StrategyPill strategy={row.strategy} /></td>
                  <td className="py-1.5 px-3 text-right font-mono"><MetricBadge value={row.returnPct} /></td>
                  <td className="py-1.5 px-3 text-right font-mono">{formatSigned(row.annualReturnPct)}</td>
                  <td className={`py-1.5 px-3 text-right font-mono font-bold ${row.sharpe > 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                    {row.sharpe.toFixed(2)}
                  </td>
                  <td className="py-1.5 px-3 text-right font-mono text-rose-600">{row.maxDdPct.toFixed(2)}%</td>
                  <td className="py-1.5 px-3 text-right font-mono">{row.winRatePct.toFixed(2)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};

const SectionPart8 = () => (
  <section id="part-8" className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-6">
    <div className="border-b border-slate-100 pb-3">
      <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">Pages 82–89</span>
      <h2 className="text-lg font-extrabold text-slate-900">PART 8: STRATEGY EVALUATION &amp; CONSISTENCY ANALYSIS</h2>
      <p className="text-xs text-slate-500 mt-0.5">
        Part 8.1 Best Strategy per Asset &amp; Period (21 Rows) | Part 8.2 Full Multi-Index Pivot Table (consistency_df, 17 Columns) | Part 8.3 Strategy Consistency Analysis (Out[79])
      </p>
    </div>

    {/* Part 8.1 & Part 8.3 */}
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      <div className="xl:col-span-7">
        <h3 className="text-sm font-bold text-slate-900 mb-2">Part 8.1: Best Strategy per Asset &amp; Period (Pages 83–84)</h3>
        <div className="overflow-x-auto max-h-96 overflow-y-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-slate-600 uppercase tracking-wider">
              <tr>
                <th className="py-2 px-2.5 font-semibold">Row</th>
                <th className="py-2 px-2.5 font-semibold">Asset</th>
                <th className="py-2 px-2.5 font-semibold">Period</th>
                <th className="py-2 px-2.5 font-semibold">Strategy</th>
                <th className="py-2 px-2.5 font-semibold text-right">Return %</th>
                <th className="py-2 px-2.5 font-semibold text-right">Sharpe</th>
                <th className="py-2 px-2.5 font-semibold text-right">Max DD %</th>
                <th className="py-2 px-2.5 font-semibold text-right">Win Rate %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {PART_8_1_BEST_STRATEGY.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="py-1.5 px-2.5 font-mono text-slate-400">{r.id}</td>
                  <td className="py-1.5 px-2.5 font-bold text-slate-900">{r.asset}</td>
                  <td className="py-1.5 px-2.5"><PeriodBadge period={r.period} /></td>
                  <td className="py-1.5 px-2.5"><StrategyPill strategy={r.strategy} /></td>
                  <td className="py-1.5 px-2.5 text-right font-mono"><MetricBadge value={r.returnPct} /></td>
                  <td className={`py-1.5 px-2.5 text-right font-mono font-bold ${r.sharpe > 0 ? 'text-emerald-700' : 'text-slate-600'}`}>
                    {r.sharpe.toFixed(2)}
                  </td>
                  <td className="py-1.5 px-2.5 text-right font-mono text-rose-600">{r.maxDdPct.toFixed(2)}%</td>
                  <td className="py-1.5 px-2.5 text-right font-mono">{r.winRatePct.toFixed(2)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="xl:col-span-5">
        <h3 className="text-sm font-bold text-slate-900 mb-2">Part 8.3: Strategy Consistency Analysis (`Out[79]`, Page 89)</h3>
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase tracking-wider">
                <th className="py-2 px-3 font-semibold">#</th>
                <th className="py-2 px-3 font-semibold">Asset</th>
                <th className="py-2 px-3 font-semibold text-right">Training Sharpe</th>
                <th className="py-2 px-3 font-semibold text-right">Forward Sharpe</th>
                <th className="py-2 px-3 font-semibold text-right">Difference</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {CONSISTENCY_TABLE.map((row) => (
                <tr key={row.asset} className="hover:bg-slate-50">
                  <td className="py-2 px-3 font-mono text-slate-400">{row.idx}</td>
                  <td className="py-2 px-3 font-bold text-slate-900">{row.asset}</td>
                  <td className={`py-2 px-3 text-right font-mono ${row.trainingSharpe > 0 ? 'text-emerald-700 font-semibold' : 'text-slate-600'}`}>
                    {row.trainingSharpe.toFixed(2)}
                  </td>
                  <td className={`py-2 px-3 text-right font-mono ${row.forwardSharpe > 0 ? 'text-emerald-700 font-semibold' : 'text-rose-600'}`}>
                    {row.forwardSharpe.toFixed(2)}
                  </td>
                  <td className="py-2 px-3 text-right font-mono">
                    <span className={`px-2 py-0.5 rounded font-semibold ${row.asset === 'BITCOIN' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                      {row.difference.toFixed(2)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>

    {/* Part 8.2 Full Multi-Index Pivot Table (Pages 86–87) */}
    <div>
      <h3 className="text-sm font-bold text-slate-900 mb-1">Part 8.2: Period Comparison Summary — Full Multi-Index Pivot Table (`consistency_df`, Pages 86–87)</h3>
      <p className="text-xs text-slate-500 mb-2">
        Exact 21-row × 15-metric pivot comparing Forward, Training, and Validation across Annual Return %, Max DD %, Return %, Sharpe, and Win Rate %
      </p>
      <div className="overflow-x-auto border border-slate-200 rounded-xl">
        <table className="w-full text-right border-collapse text-[11px] font-mono whitespace-nowrap">
          <thead>
            <tr className="bg-slate-100 border-b border-slate-200 text-slate-700 font-sans">
              <th rowSpan={2} className="py-2 px-2.5 text-left font-bold border-r border-slate-200 sticky left-0 bg-slate-100 z-10">Asset</th>
              <th rowSpan={2} className="py-2 px-2.5 text-left font-bold border-r border-slate-200">Strategy</th>
              <th colSpan={3} className="py-1.5 px-2 text-center font-bold border-r border-slate-200 bg-indigo-50/70 text-indigo-900">Annual Return %</th>
              <th colSpan={3} className="py-1.5 px-2 text-center font-bold border-r border-slate-200 bg-rose-50/70 text-rose-900">Max DD %</th>
              <th colSpan={3} className="py-1.5 px-2 text-center font-bold border-r border-slate-200 bg-emerald-50/70 text-emerald-900">Return %</th>
              <th colSpan={3} className="py-1.5 px-2 text-center font-bold border-r border-slate-200 bg-amber-50/70 text-amber-900">Sharpe</th>
              <th colSpan={3} className="py-1.5 px-2 text-center font-bold bg-sky-50/70 text-sky-900">Win Rate %</th>
            </tr>
            <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-sans text-[10px] uppercase">
              <th className="py-1.5 px-2">Fwd</th><th className="py-1.5 px-2">Train</th><th className="py-1.5 px-2 border-r border-slate-200">Valid</th>
              <th className="py-1.5 px-2">Fwd</th><th className="py-1.5 px-2">Train</th><th className="py-1.5 px-2 border-r border-slate-200">Valid</th>
              <th className="py-1.5 px-2">Fwd</th><th className="py-1.5 px-2">Train</th><th className="py-1.5 px-2 border-r border-slate-200">Valid</th>
              <th className="py-1.5 px-2">Fwd</th><th className="py-1.5 px-2">Train</th><th className="py-1.5 px-2 border-r border-slate-200">Valid</th>
              <th className="py-1.5 px-2">Fwd</th><th className="py-1.5 px-2">Train</th><th className="py-1.5 px-2">Valid</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {PART_8_2_PIVOT_ROWS.map((r, i) => (
              <tr key={`${r.asset}-${r.strategy}`} className={i % 3 === 2 ? 'border-b-2 border-slate-200 hover:bg-slate-50' : 'hover:bg-slate-50'}>
                <td className="py-1.5 px-2.5 text-left font-sans font-bold text-slate-900 border-r border-slate-200 sticky left-0 bg-white">
                  {i % 3 === 0 ? r.asset : ''}
                </td>
                <td className="py-1.5 px-2.5 text-left font-sans font-medium text-slate-700 border-r border-slate-200">{r.strategy}</td>
                <td className="py-1.5 px-2">{r.annFwd.toFixed(2)}</td>
                <td className="py-1.5 px-2">{r.annTrain.toFixed(2)}</td>
                <td className="py-1.5 px-2 border-r border-slate-200">{r.annValid.toFixed(2)}</td>

                <td className="py-1.5 px-2 text-rose-600">{r.ddFwd.toFixed(2)}</td>
                <td className="py-1.5 px-2 text-rose-600">{r.ddTrain.toFixed(2)}</td>
                <td className="py-1.5 px-2 border-r border-slate-200 text-rose-600">{r.ddValid.toFixed(2)}</td>

                <td className={`py-1.5 px-2 font-semibold ${r.retFwd > 0 ? 'text-emerald-700' : r.retFwd < 0 ? 'text-rose-600' : ''}`}>{r.retFwd.toFixed(2)}</td>
                <td className={`py-1.5 px-2 font-semibold ${r.retTrain > 0 ? 'text-emerald-700' : r.retTrain < 0 ? 'text-rose-600' : ''}`}>{r.retTrain.toFixed(2)}</td>
                <td className={`py-1.5 px-2 border-r border-slate-200 font-semibold ${r.retValid > 0 ? 'text-emerald-700' : r.retValid < 0 ? 'text-rose-600' : ''}`}>{r.retValid.toFixed(2)}</td>

                <td className="py-1.5 px-2">{r.shFwd.toFixed(2)}</td>
                <td className="py-1.5 px-2">{r.shTrain.toFixed(2)}</td>
                <td className="py-1.5 px-2 border-r border-slate-200">{r.shValid.toFixed(2)}</td>

                <td className="py-1.5 px-2">{r.wrFwd.toFixed(2)}</td>
                <td className="py-1.5 px-2">{r.wrTrain.toFixed(2)}</td>
                <td className="py-1.5 px-2">{r.wrValid.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  </section>
);

const SectionPart9And10 = () => {
  const [selectedMaIndex, setSelectedMaIndex] = useState(1);
  const activeMa = SENSITIVITY_DATA[selectedMaIndex];

  return (
    <section id="part-9-10" className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-6">
      <div className="border-b border-slate-100 pb-3">
        <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">Pages 89–101</span>
        <h2 className="text-lg font-extrabold text-slate-900">PARTS 9 &amp; 10: EQUAL-WEIGHT PORTFOLIO, SENSITIVITY ANALYSIS &amp; FINAL VERIFICATION</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Part 9.2 Portfolio Growth Curve | Part 9.3 Portfolio Metrics Table | Part 9.4 Portfolio Drawdown Curve | Part 10 Sensitivity Analysis | Page 101 Final Verification Cell
        </p>
      </div>

      {/* Part 9.3 Table + KPI Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        <div className="lg:col-span-5 overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase tracking-wider">
                <th className="py-2 px-3 font-semibold">#</th>
                <th className="py-2 px-3 font-semibold">Part 9.3 Metric</th>
                <th className="py-2 px-3 font-semibold text-right">Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {PORTFOLIO_METRICS_TABLE.map((m) => (
                <tr key={m.idx} className="hover:bg-slate-50">
                  <td className="py-2 px-3 font-mono text-slate-400">{m.idx}</td>
                  <td className="py-2 px-3 font-bold text-slate-900">{m.metric}</td>
                  <td className={`py-2 px-3 text-right font-mono font-extrabold ${Number(m.value) > 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                    {m.value}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200">
            <div className="text-[11px] font-bold uppercase text-emerald-800">Portfolio Return (%)</div>
            <div className="text-2xl font-extrabold font-mono text-emerald-700 mt-1">+47.04%</div>
            <div className="text-[11px] text-slate-600 mt-0.5">RM 10,000 → RM 14,704</div>
          </div>
          <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200">
            <div className="text-[11px] font-bold uppercase text-indigo-800">Portfolio Sharpe Ratio</div>
            <div className="text-2xl font-extrabold font-mono text-indigo-700 mt-1">0.06</div>
            <div className="text-[11px] text-slate-600 mt-0.5">Modest risk-adjusted return</div>
          </div>
          <div className="p-4 rounded-xl bg-rose-50/70 border border-rose-200">
            <div className="text-[11px] font-bold uppercase text-rose-800">Portfolio Max Drawdown</div>
            <div className="text-2xl font-extrabold font-mono text-rose-700 mt-1">-33.62%</div>
            <div className="text-[11px] text-slate-600 mt-0.5">Peak ~RM 20,000 → ~RM 13,266</div>
          </div>
        </div>
      </div>

      {/* Part 9.2 & Part 9.4 Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-6 border border-slate-200 rounded-xl p-4">
          <h3 className="text-sm font-bold text-slate-900 mb-1">Part 9.2: Equal Weight Portfolio Curve (Page 93)</h3>
          <p className="text-xs text-slate-500 mb-3">Cumulative portfolio trajectory across 3,150 daily observations</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={EQUAL_WEIGHT_TRAJECTORY} margin={{ top: 8, right: 14, left: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="obs" tick={{ fontSize: 10, fill: '#475569' }} />
                <YAxis domain={[9500, 20500]} tick={{ fontSize: 10, fill: '#475569' }} />
                <ReferenceLine y={10000} stroke="#94a3b8" strokeDasharray="3 3" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#fff', borderColor: '#cbd5e1', borderRadius: '8px', fontSize: '11px' }}
                  formatter={(val) => [`RM ${Number(val).toLocaleString()}`, 'Portfolio Value']}
                />
                <Line type="monotone" dataKey="equity" stroke="#1f77b4" strokeWidth={1.8} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-6 border border-slate-200 rounded-xl p-4">
          <h3 className="text-sm font-bold text-slate-900 mb-1">Part 9.4: Portfolio Drawdown Curve (Page 98)</h3>
          <p className="text-xs text-slate-500 mb-3">Percentage decline from running peak (Max DD = -33.62%)</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={EQUAL_WEIGHT_TRAJECTORY} margin={{ top: 8, right: 14, left: -4, bottom: 4 }}>
                <defs>
                  <linearGradient id="p94dd" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0.45} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="obs" tick={{ fontSize: 10, fill: '#475569' }} />
                <YAxis domain={[-36, 1]} tick={{ fontSize: 10, fill: '#475569' }} unit="%" />
                <ReferenceLine y={0} stroke="#64748b" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#fff', borderColor: '#cbd5e1', borderRadius: '8px', fontSize: '11px' }}
                  formatter={(val) => [`${Number(val).toFixed(2)}%`, 'Drawdown (%)']}
                />
                <Area type="monotone" dataKey="drawdown" stroke="#ef4444" strokeWidth={1.3} fill="url(#p94dd)" isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Part 10 Sensitivity Analysis + Page 101 Final Verification Cell */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start pt-2">
        <div className="xl:col-span-7 border border-slate-200 rounded-xl p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Part 10: Sensitivity Analysis — FBMKLCI MA(Fast, Slow) (Page 100)</h3>
              <p className="text-xs text-slate-500">Click any row or bar to inspect simulated FBMKLCI return across MA parameter pairs</p>
            </div>
            <span className="text-xs font-mono bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded font-semibold">
              Active: {activeMa.label} ({activeMa.returnPct.toFixed(2)}%)
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            <div className="md:col-span-5 overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                    <th className="py-2 px-2.5">#</th>
                    <th className="py-2 px-2.5">Fast</th>
                    <th className="py-2 px-2.5">Slow</th>
                    <th className="py-2 px-2.5 text-right">Return %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {SENSITIVITY_DATA.map((row, idx) => (
                    <tr
                      key={row.label}
                      onClick={() => setSelectedMaIndex(idx)}
                      className={`cursor-pointer ${selectedMaIndex === idx ? 'bg-indigo-50 font-bold' : 'hover:bg-slate-50'}`}
                    >
                      <td className="py-2 px-2.5 font-mono text-slate-400">{row.idx}</td>
                      <td className="py-2 px-2.5 font-mono">{row.fast}</td>
                      <td className="py-2 px-2.5 font-mono">{row.slow}</td>
                      <td className="py-2 px-2.5 text-right font-mono text-rose-600">{row.returnPct.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="md:col-span-7 h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={SENSITIVITY_DATA} margin={{ top: 10, right: 15, left: -10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fontWeight: 600, fill: '#334155' }} />
                  <YAxis domain={[-22, 0]} tick={{ fontSize: 10, fill: '#475569' }} unit="%" />
                  <ReferenceLine y={0} stroke="#64748b" />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#fff', borderColor: '#cbd5e1', borderRadius: '8px', fontSize: '11px' }}
                    formatter={(val) => [`${Number(val).toFixed(2)}%`, 'Return %']}
                  />
                  <Bar dataKey="returnPct" radius={[5, 5, 0, 0]} barSize={46} onClick={(_, idx) => setSelectedMaIndex(idx)}>
                    {SENSITIVITY_DATA.map((entry, idx) => (
                      <Cell key={entry.label} fill={idx === selectedMaIndex ? '#4f46e5' : '#94a3b8'} className="cursor-pointer" />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Final Verification Cell (Page 101) */}
        <div className="xl:col-span-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Final Verification Cell (Page 101)</h3>
          <p className="text-xs text-slate-500">
            FBMKLCI Training (<code className="bg-slate-100 px-1 rounded">human_strategy(train)</code>) initial capital, final portfolio value, and performance metrics dictionary:
          </p>
          <ColabConsoleBlock title="In [Final]: FBMKLCI Training Verification (Page 101)" code={FINAL_CELL_101_STDOUT} />
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-2 gap-2 text-xs">
            <div>
              <span className="text-slate-500 block">Initial Portfolio:</span>
              <span className="font-mono font-bold text-slate-900">RM 10,000.00</span>
            </div>
            <div>
              <span className="text-slate-500 block">Ending Portfolio:</span>
              <span className="font-mono font-bold text-rose-700">RM 8,274.5308</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

// ============================================================================
// 5. MAIN DASHBOARD APPLICATION SHELL
// ============================================================================

export default function App() {
  const [activeTab, setActiveTab] = useState('all');

  const tabs = [
    { id: 'all', label: 'All Colab Outputs (Part 1–10)', subtitle: 'Complete Page 1–101 Mirror', icon: BookOpen },
    { id: 'eda', label: 'EDA & Market (Parts 1–2)', subtitle: 'Stats, 14 Plots & Heatmap', icon: Database },
    { id: 'strategy', label: 'Strategy & AI Log (Parts 3–4)', subtitle: 'Rules, AI Log & Data Split', icon: Cpu },
    { id: 'training', label: 'Training 2016–2024 (Part 5)', subtitle: '21 Plots & 2 Tables', icon: LineChartIcon },
    { id: 'val_fwd', label: 'Validation & Forward (6–7)', subtitle: '2025 & 2026 Tables + 21 Plots', icon: TrendingUp },
    { id: 'eval_port', label: 'Eval, Portfolio & Sens. (8–10)', subtitle: 'Pivot, Portfolio & Cell 101', icon: PieChart },
  ];

  const jumpLinks = [
    { href: '#part-1', label: 'Part 1: Loading' },
    { href: '#part-2', label: 'Part 2: EDA' },
    { href: '#part-3-4', label: 'Parts 3–4: AI Log & Split' },
    { href: '#part-5', label: 'Part 5: Training' },
    { href: '#part-6', label: 'Part 6: Validation' },
    { href: '#part-7', label: 'Part 7: Forward' },
    { href: '#part-8', label: 'Part 8: Evaluation & Pivot' },
    { href: '#part-9-10', label: 'Parts 9–10: Portfolio & Cell 101' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-14">
      {/* Executive Header */}
      <header className="bg-slate-900 text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="px-2.5 py-0.5 rounded-md bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-bold tracking-wider uppercase">
                  STQA 3013 Group Assignment
                </span>
                <span className="px-2.5 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-medium">
                  100% Complete Colab Output Mirror (Pages 1–101)
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                {PROJECT_METADATA.title}
              </h1>
              <p className="text-sm text-slate-300 mt-1 max-w-3xl">
                {PROJECT_METADATA.subtitle}
              </p>
            </div>

            {/* Global Simulation Constants */}
            <div className="grid grid-cols-3 gap-2.5 bg-slate-800/90 border border-slate-700/80 p-3 rounded-xl shrink-0">
              <div className="px-2">
                <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">INITIAL_CAPITAL</div>
                <div className="text-sm font-bold font-mono text-white mt-0.5">10000</div>
              </div>
              <div className="px-2 border-l border-slate-700">
                <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">RISK_FREE_RATE</div>
                <div className="text-sm font-bold font-mono text-emerald-400 mt-0.5">0.03 (3%)</div>
              </div>
              <div className="px-2 border-l border-slate-700">
                <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">TRANSACTION_COST</div>
                <div className="text-sm font-bold font-mono text-amber-400 mt-0.5">0.002 (0.2%)</div>
              </div>
            </div>
          </div>

          {/* All 5 Team Members & Analysis Windows */}
          <div className="mt-5 pt-4 border-t border-slate-800 flex flex-col xl:flex-row xl:items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-slate-400 font-semibold mr-1">
                <Users className="w-3.5 h-3.5 text-indigo-400" /> Team Members:
              </span>
              {PROJECT_METADATA.team.map((m) => (
                <span
                  key={m.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-800 text-slate-200 border border-slate-700/70"
                >
                  <span className="text-slate-400 font-mono">{m.rank}.</span>
                  <span className="font-medium">{m.name}</span>
                  <span className="font-mono text-[11px] text-indigo-300">{m.id}</span>
                </span>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800/80 text-slate-300 border border-slate-700/60">
                <Calendar className="w-3 h-3 text-slate-400" />
                <strong>Train:</strong> 2016-01-01 – 2024-12-31
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800/80 text-sky-300 border border-slate-700/60">
                <strong>Valid:</strong> 2025-01-01 – 2025-12-31
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800/80 text-emerald-300 border border-slate-700/60">
                <strong>Fwd:</strong> 2026-01-01 – 2026-09-30
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        {/* 6 Navigation Tabs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2 mb-5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 p-2.5 rounded-xl border text-left transition-all ${
                  isActive
                    ? 'bg-white border-indigo-600 shadow-md ring-2 ring-indigo-600/15'
                    : 'bg-white/85 border-slate-200 hover:bg-white hover:border-slate-300 shadow-xs'
                }`}
              >
                <div className={`p-1.5 rounded-lg shrink-0 ${isActive ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className={`text-[11px] font-bold truncate ${isActive ? 'text-indigo-950' : 'text-slate-800'}`}>
                    {tab.label}
                  </div>
                  <div className="text-[10px] text-slate-500 truncate">{tab.subtitle}</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Quick Jump Bar when viewing All Colab Outputs */}
        {activeTab === 'all' && (
          <div className="bg-white rounded-xl border border-slate-200 px-4 py-2.5 mb-6 shadow-xs flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-slate-700 mr-1">Jump to Notebook Section:</span>
            {jumpLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 font-medium transition"
              >
                {link.label}
              </a>
            ))}
          </div>
        )}

        {/* Render Active View */}
        <div className="space-y-8">
          {activeTab === 'all' && (
            <>
              <SectionPart1 />
              <SectionPart2 />
              <SectionPart3And4 />
              <SectionPart5 />
              <SectionPart6 />
              <SectionPart7 />
              <SectionPart8 />
              <SectionPart9And10 />
            </>
          )}

          {activeTab === 'eda' && (
            <>
              <SectionPart1 />
              <SectionPart2 />
            </>
          )}

          {activeTab === 'strategy' && <SectionPart3And4 />}

          {activeTab === 'training' && <SectionPart5 />}

          {activeTab === 'val_fwd' && (
            <>
              <SectionPart6 />
              <SectionPart7 />
            </>
          )}

          {activeTab === 'eval_port' && (
            <>
              <SectionPart8 />
              <SectionPart9And10 />
            </>
          )}
        </div>
      </main>
    </div>
  );
}