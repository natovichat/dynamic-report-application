import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const app = express();
const PORT = 3000;

// Lazy initialization of the Gemini Client
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error('GEMINI_API_KEY is missing. Please add it to Settings > Secrets context.');
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

app.use(express.json({ limit: '50mb' }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// 1. AI Dataset Schema Analyzer
app.post('/api/gemini/analyze', async (req, res) => {
  try {
    const { columns, sampleData, name } = req.body;
    
    // Fallback if API key missing
    if (!process.env.GEMINI_API_KEY) {
      return res.json({
        explanation: `[Preview Mode - No API Key Found] Analyzed dataset '${name || 'Custom Upload'}'. Automatically recommended visualization setup. Add your actual GEMINI_API_KEY inside the Secrets panel to activate full capabilities.`,
        suggestedWidgets: [
          {
            title: `Sessions vs Engagement Over Date`,
            subtitle: `Recommended for ${name || 'dataset'}`,
            type: 'bar',
            xKey: columns[0]?.name || 'Date',
            yKey: columns.find((c: any) => c.type === 'number')?.name || 'Sessions',
            colorScheme: 'primary',
            aggregate: 'sum'
          }
        ],
        recommendedMetrics: columns.filter((c: any) => c.type === 'number').map((c: any) => c.name).slice(0, 3),
        recommendedDimensions: columns.filter((c: any) => c.type === 'string' || c.type === 'date').map((c: any) => c.name).slice(0, 3)
      });
    }

    const ai = getGeminiClient();
    const prompt = `
      You are an expert Enterprise B2B Business Intelligence and Analytics analyst.
      Analyze the schema and sample rows of this custom dataset called "${name || 'Custom Data'}".
      
      Columns: ${JSON.stringify(columns)}
      Sample Rows (first 10 max): ${JSON.stringify(sampleData?.slice(0, 10))}

      Based on these columns and data ranges, output a structured analysis recommend:
      1. A paragraph explaining what this tables is (explanation).
      2. Recommended columns to use as quantitative metrics (recommendedMetrics).
      3. Recommended columns to use as qualitative dimensions (recommendedDimensions).
      4. A list of 1 to 3 highly visual Chart widgets (suggestedWidgets) that would look spectacular as interactive Recharts. 
         - xKey must exist in standard dimensions.
         - yKey must exist in quantitative numeric columns.
         - type must be one of: 'bar', 'line', 'area', 'pie', 'scatter'.
         - aggregate must be one of: 'sum', 'avg', 'count', 'none'.
         - colorScheme must be one of: 'primary', 'secondary', 'tertiary', 'emerald', 'error', 'warm'.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          required: ['explanation', 'recommendedMetrics', 'recommendedDimensions', 'suggestedWidgets'],
          properties: {
            explanation: { type: Type.STRING },
            recommendedMetrics: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            recommendedDimensions: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            suggestedWidgets: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ['title', 'subtitle', 'type', 'xKey', 'yKey', 'colorScheme', 'aggregate'],
                properties: {
                  title: { type: Type.STRING },
                  subtitle: { type: Type.STRING },
                  type: { type: Type.STRING },
                  xKey: { type: Type.STRING },
                  yKey: { type: Type.STRING },
                  colorScheme: { type: Type.STRING },
                  aggregate: { type: Type.STRING }
                }
              }
            }
          }
        }
      }
    });

    const text = response.text;
    res.json(JSON.parse(text || '{}'));
  } catch (error: any) {
    console.error('Error in analyze API:', error);
    res.status(500).json({ error: error.message || 'Internal analysis error' });
  }
});

// 2. Chat Query Copilot
app.post('/api/gemini/query', async (req, res) => {
  try {
    const { userQuery, sourceName, columns, sampleData } = req.body;

    if (!process.env.GEMINI_API_KEY) {
      return res.json({
        answer: `[Preview Mode - No API Key Found] You queried: "${userQuery}". Connecting to ${sourceName}. I can see relevant columns. Please configure your actual Google AI Studio GEMINI_API_KEY to activate full natural language chart building!`,
        suggestedWidget: null
      });
    }

    const ai = getGeminiClient();
    const prompt = `
      You are an interactive B2B Dashboard Copilot.
      The user is viewing a source named "${sourceName}".
      The active schema columns: ${JSON.stringify(columns)}
      Sample table rows: ${JSON.stringify(sampleData?.slice(0, 5))}

      The user asks: "${userQuery}"

      Your task:
      1. Formulate a friendly, concise response answering their query, explaining details or suggesting a dynamic chart we could add.
      2. If their query explicitly asks to "show", "plot", "chart", "map", "draw", "visualize", or build something of that nature, or if it naturally lends itself to a visualization, fill in the "suggestedWidget" object.
         - Otherwise, set "suggestedWidget" to null.
      
      Widget rules:
      - xKey MUST be one of the dimension columns.
      - yKey MUST be one of the quantitative metric columns (type: number).
      - type: 'bar' | 'line' | 'area' | 'pie' | 'scatter'.
      - aggregate: 'sum' | 'avg' | 'count' | 'none'.
      - colorScheme: 'primary' | 'secondary' | 'tertiary' | 'emerald' | 'error' | 'warm'.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          required: ['answer', 'suggestedWidget'],
          properties: {
            answer: { type: Type.STRING },
            suggestedWidget: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                subtitle: { type: Type.STRING },
                type: { type: Type.STRING },
                xKey: { type: Type.STRING },
                yKey: { type: Type.STRING },
                colorScheme: { type: Type.STRING },
                aggregate: { type: Type.STRING }
              }
            }
          }
        }
      }
    });

    const result = JSON.parse(response.text || '{}');
    res.json(result);
  } catch (error: any) {
    console.error('Error in query API:', error);
    res.status(500).json({ error: error.message || 'Internal query error' });
  }
});

// 3. AI Statistical Summary Explanation Handler
app.post('/api/gemini/explain', async (req, res) => {
  try {
    const { title, xKey, yKey, type, aggregatedData } = req.body;

    if (!process.env.GEMINI_API_KEY) {
      return res.json({
        summary: `This chart presents the total aggregated ${yKey} mapped across ${xKey}. [Preview Mode: Connect Your GEMINI_API_KEY in the Secrets menu to see sophisticated, customized commercial insights, key alerts, and strategic action plans generated in real-time by Google Gemini.]`,
        keyInsights: [
          `No API Key configured.`,
          `Showing standard visualization aggregation for ${title}.`
        ],
        actionItems: [
          `Configure GEMINI_API_KEY in settings to trigger advanced corporate optimization suggestions.`
        ]
      });
    }

    const ai = getGeminiClient();
    const prompt = `
      You are a brilliant Chief Financial Officer (CFO) and Analytics Officer.
      Generate a professional CFO/executive statistical analysis based on the aggregated values for this widget:
      
      Chart Widget Title: "${title}"
      X Axis Mapping Column (${xKey}): Y Axis Value Column (${yKey}), Chart Style: ${type}
      Aggregated Chart Series Data (to examine): ${JSON.stringify(aggregatedData)}

      Instructions:
      Analyze the trends, outliers, highs, and lows in the data. Be highly specific. Mention real numbers from the payload!
      Provide:
      1. A short, highly authoritative 2-3 sentence executive summary.
      2. Three (3) concrete insights about top/bottom performers, peaks, or growth curves.
      3. Two (2) clear tactical action recommendations for executive management.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          required: ['summary', 'keyInsights', 'actionItems'],
          properties: {
            summary: { type: Type.STRING },
            keyInsights: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            actionItems: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          }
        }
      }
    });

    res.json(JSON.parse(response.text || '{}'));
  } catch (error: any) {
    console.error('Error in explain API:', error);
    res.status(500).json({ error: error.message || 'Internal logic error' });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Analytics server listening on port ${PORT}`);
  });
}

startServer();
