import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);

const MAX_BASE64_LENGTH = 7_000_000; // ~5 MB decoded image
const MAX_DESCRIPTION_LENGTH = 500;

interface AnalyzedFoodItem {
  name: string;
  portion: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

interface AnalyzedMealResponse {
  mealName: string;
  suggestedCategory: 'Kahvaltı' | 'Öğle' | 'Akşam' | 'Ara Öğün';
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  confidenceNote: string;
  items: AnalyzedFoodItem[];
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function clampMetric(value: unknown, max: number): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(max, Math.round(n * 10) / 10);
}

function sanitizeText(value: unknown, maxLen: number, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  return value.trim().slice(0, maxLen) || fallback;
}

function normalizeCategory(
  value: unknown
): 'Kahvaltı' | 'Öğle' | 'Akşam' | 'Ara Öğün' {
  if (
    value === 'Kahvaltı' ||
    value === 'Öğle' ||
    value === 'Akşam' ||
    value === 'Ara Öğün'
  ) {
    return value;
  }
  return 'Öğle';
}

const NUTRITION_SCHEMA = {
  type: 'object',
  properties: {
    mealName: {
      type: 'string',
      description: 'Öğünün kısa ve anlaşılır Türkçe adı.',
    },
    suggestedCategory: {
      type: 'string',
      enum: ['Kahvaltı', 'Öğle', 'Akşam', 'Ara Öğün'],
      description: 'Öğüne en uygun kategori.',
    },
    calories: {
      type: 'number',
      description: 'Toplam tahmini enerji değeri (kcal).',
    },
    protein: { type: 'number', description: 'Toplam protein (gram).' },
    carbs: { type: 'number', description: 'Toplam karbonhidrat (gram).' },
    fat: { type: 'number', description: 'Toplam yağ (gram).' },
    fiber: { type: 'number', description: 'Toplam lif (gram).' },
    confidenceNote: {
      type: 'string',
      description:
        'Porsiyon tahmini ve besin dengesi hakkında tek cümlelik Türkçe bilgilendirme.',
    },
    items: {
      type: 'array',
      description: 'Tespit edilen tekil yiyecekler ve besin değerleri.',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Yiyeceğin Türkçe adı.' },
          portion: {
            type: 'string',
            description: 'Tahmini porsiyon (ör. 150 g, 2 adet, 1 kase).',
          },
          calories: { type: 'number', description: 'Kalori (kcal).' },
          protein: { type: 'number', description: 'Protein (g).' },
          carbs: { type: 'number', description: 'Karbonhidrat (g).' },
          fat: { type: 'number', description: 'Yağ (g).' },
        },
        required: ['name', 'portion', 'calories', 'protein', 'carbs', 'fat'],
      },
    },
  },
  required: [
    'mealName',
    'suggestedCategory',
    'calories',
    'protein',
    'carbs',
    'fat',
    'fiber',
    'confidenceNote',
    'items',
  ],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '8mb' }));

  app.post('/api/nutrition/analyze', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Besin analizi servisi şu an yapılandırılmamış. Lütfen daha sonra tekrar dene.',
      });
      return;
    }

    const body = (req.body ?? {}) as {
      imageBase64?: unknown;
      mimeType?: unknown;
      description?: unknown;
    };

    const rawDesc =
      typeof body.description === 'string'
        ? body.description.trim().slice(0, MAX_DESCRIPTION_LENGTH)
        : '';

    let cleanBase64 = '';
    let validMimeType = '';

    if (typeof body.imageBase64 === 'string' && body.imageBase64.trim().length > 0) {
      const candidateMime =
        typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : '';
      if (!ALLOWED_IMAGE_MIME_TYPES.has(candidateMime)) {
        res.status(400).json({
          error: 'Desteklenmeyen görsel formatı. JPEG, PNG veya WebP yükleyebilirsin.',
        });
        return;
      }

      const stripped = body.imageBase64
        .trim()
        .replace(/^data:image\/[a-z0-9.+-]+;base64,/i, '')
        .replace(/\s+/g, '');

      if (
        stripped.length === 0 ||
        stripped.length > MAX_BASE64_LENGTH ||
        !/^[A-Za-z0-9+/=]+$/.test(stripped)
      ) {
        res.status(400).json({
          error: 'Görsel verisi geçersiz veya boyutu çok büyük (maksimum 5 MB).',
        });
        return;
      }

      cleanBase64 = stripped;
      validMimeType = candidateMime;
    }

    if (!cleanBase64 && !rawDesc) {
      res.status(400).json({
        error: 'Analiz için bir yemek fotoğrafı seç veya yemeği kısaca yaz.',
      });
      return;
    }

    const inputBlocks: Array<
      | { type: 'image'; mime_type: string; data: string }
      | { type: 'text'; text: string }
    > = [];

    if (cleanBase64) {
      inputBlocks.push({
        type: 'image',
        mime_type: validMimeType,
        data: cleanBase64,
      });
    }

    const userPrompt = cleanBase64
      ? rawDesc
        ? `Bu yemek fotoğrafındaki tüm yiyecekleri analiz et ve kullanıcının şu notunu da dikkate al: "${rawDesc}". Her yiyecek için gerçekçi porsiyon, kcal, protein, karbonhidrat, yağ ve toplam lif değerlerini Türkçe JSON olarak döndür.`
        : 'Bu yemek fotoğrafındaki tüm yiyecekleri tespit et. Her yiyecek için gerçekçi porsiyon, kcal, protein, karbonhidrat, yağ ve toplam lif değerlerini Türkçe JSON olarak döndür.'
      : `Şu öğünün gerçekçi besin değerlerini analiz et ve Türkçe JSON olarak döndür: "${rawDesc}".`;

    inputBlocks.push({ type: 'text', text: userPrompt });

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'Sen deneyimli bir spor diyetisyeni ve besin analistisin. Görseldeki veya açıklaması verilen Türk mutfağı ve dünya mutfağı yemeklerini doğru şekilde tanır, gerçekçi porsiyon tahminleri yaparak kcal, protein (g), karbonhidrat (g), yağ (g) ve lif (g) hesaplamalarını üretirsin. Tüm metinler doğal Türkçe olmalıdır. Görselde yemek yoksa mealName alanını "Yemek tespit edilemedi" yap ve sayısal değerleri 0 döndür.',
        input: inputBlocks,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: NUTRITION_SCHEMA,
        },
        generation_config: {
          thinking_level: 'low',
        },
      });

      const rawOutput = interaction.output_text?.trim() ?? '';
      if (!rawOutput) {
        res.status(502).json({
          error: 'Besin analizi sonucu alınamadı. Lütfen tekrar dene.',
        });
        return;
      }

      const parsed = JSON.parse(rawOutput) as Record<string, unknown>;
      const rawItems = Array.isArray(parsed.items) ? parsed.items : [];

      const items: AnalyzedFoodItem[] = rawItems.slice(0, 20).map((it) => {
        const obj = (it ?? {}) as Record<string, unknown>;
        return {
          name: sanitizeText(obj.name, 80, 'Bilinmeyen yiyecek'),
          portion: sanitizeText(obj.portion, 40, '1 porsiyon'),
          calories: Math.round(clampMetric(obj.calories, 5000)),
          protein: clampMetric(obj.protein, 500),
          carbs: clampMetric(obj.carbs, 1000),
          fat: clampMetric(obj.fat, 500),
        };
      });

      const result: AnalyzedMealResponse = {
        mealName: sanitizeText(parsed.mealName, 100, 'Analiz Edilen Öğün'),
        suggestedCategory: normalizeCategory(parsed.suggestedCategory),
        calories: Math.round(clampMetric(parsed.calories, 10000)),
        protein: clampMetric(parsed.protein, 800),
        carbs: clampMetric(parsed.carbs, 1500),
        fat: clampMetric(parsed.fat, 800),
        fiber: clampMetric(parsed.fiber, 200),
        confidenceNote: sanitizeText(
          parsed.confidenceNote,
          240,
          'Değerler görsel ve porsiyon tahminine göre yaklaşık olarak hesaplanmıştır.'
        ),
        items,
      };

      res.json(result);
    } catch (err: unknown) {
      const status =
        typeof (err as { status?: number })?.status === 'number'
          ? (err as { status: number }).status
          : 500;

      if (status === 429) {
        res.status(429).json({
          error: 'Şu an çok fazla analiz isteği var. Biraz bekleyip tekrar dene.',
        });
        return;
      }

      if (status === 400 || status === 403) {
        res.status(status).json({
          error:
            'Analiz isteği işlenemedi. Farklı bir fotoğraf deneyebilir veya yemeği yazarak hesaplayabilirsin.',
        });
        return;
      }

      console.error('Nutrition analyze error:', err);
      res.status(502).json({
        error: 'Yemek analizi sırasında beklenmeyen bir hata oluştu. Tekrar dene.',
      });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { dotfiles: 'allow' }));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'Not found' });
        return;
      }
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output missing');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`A+1 server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
