import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return String(error);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health check endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'vocaby-api' });
  });

  // 1. Explain a word in depth
  app.post('/api/ai/explain', async (req, res) => {
    try {
      const { word, level, context } = req.body as {
        word?: string;
        level?: string;
        context?: string;
      };
      if (!word || typeof word !== 'string' || !word.trim()) {
        res.status(400).json({ error: 'Vui lòng nhập từ vựng cần giải thích.' });
        return;
      }

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Giải thích chi tiết từ tiếng Anh "${word.trim()}"${level ? ` (trình độ mục tiêu: ${level})` : ''}${context ? `. Ngữ cảnh thêm: ${context}` : ''}. Trình bày rõ ràng bằng tiếng Việt kết hợp ví dụ tiếng Anh chuẩn xác.`,
        config: {
          systemInstruction:
            'Bạn là giảng viên ngôn ngữ Anh chuyên nghiệp của nền tảng TOLINE.VOCAB. Hãy giải thích súc tích, thực tế, dễ nhớ, có IPA chuẩn, nghĩa tiếng Việt tự nhiên, sắc thái sử dụng (formal/informal), mẹo ghi nhớ (mnemonic), và 2 câu ví dụ kèm dịch nghĩa.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              word: { type: Type.STRING },
              ipa: { type: Type.STRING },
              partOfSpeech: { type: Type.STRING },
              cefrEstimate: { type: Type.STRING },
              meaningVi: { type: Type.STRING },
              definitionEn: { type: Type.STRING },
              nuanceAndRegister: { type: Type.STRING },
              memoryTip: { type: Type.STRING },
              examples: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    en: { type: Type.STRING },
                    vi: { type: Type.STRING },
                  },
                },
              },
              collocations: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              synonyms: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (error) {
      console.error('AI explain error:', error);
      res.status(500).json({ error: getErrorMessage(error) });
    }
  });

  // 2. Compare confusable words
  app.post('/api/ai/confusable', async (req, res) => {
    try {
      const { words } = req.body as { words?: string };
      if (!words || typeof words !== 'string' || !words.trim()) {
        res.status(400).json({ error: 'Vui lòng nhập cặp từ dễ nhầm lẫn (vd: affect vs effect).' });
        return;
      }

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Phân biệt rõ ràng các từ tiếng Anh dễ nhầm lẫn sau: "${words.trim()}". Nêu điểm khác biệt cốt lõi, cấu trúc ngữ pháp đi kèm, lỗi sai thường gặp của người Việt và ví dụ đối chiếu.`,
        config: {
          systemInstruction:
            'Bạn là chuyên gia ngữ nghĩa tiếng Anh. Hãy trả về phân tích so sánh chính xác, dễ hiểu cho người học Việt Nam.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              coreDifference: { type: Type.STRING },
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    word: { type: Type.STRING },
                    ipa: { type: Type.STRING },
                    partOfSpeech: { type: Type.STRING },
                    meaningVi: { type: Type.STRING },
                    usageRule: { type: Type.STRING },
                    exampleEn: { type: Type.STRING },
                    exampleVi: { type: Type.STRING },
                  },
                },
              },
              commonMistake: { type: Type.STRING },
              quickTip: { type: Type.STRING },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (error) {
      console.error('AI confusable error:', error);
      res.status(500).json({ error: getErrorMessage(error) });
    }
  });

  // 3. Generate contextual examples
  app.post('/api/ai/examples', async (req, res) => {
    try {
      const { word, topic, cefr } = req.body as {
        word?: string;
        topic?: string;
        cefr?: string;
      };
      if (!word || typeof word !== 'string' || !word.trim()) {
        res.status(400).json({ error: 'Vui lòng nhập từ vựng cần tạo ví dụ.' });
        return;
      }

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Tạo 4 câu ví dụ thực tế bằng tiếng Anh sử dụng từ "${word.trim()}"${topic ? ` trong ngữ cảnh chủ đề ${topic}` : ''}${cefr ? ` ở trình độ ${cefr}` : ''}. Mỗi câu gồm bản tiếng Anh tự nhiên, bản dịch tiếng Việt và giải thích ngắn vì sao dùng từ ở ngữ cảnh đó.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              word: { type: Type.STRING },
              sentences: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    contextLabel: { type: Type.STRING },
                    en: { type: Type.STRING },
                    vi: { type: Type.STRING },
                    note: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (error) {
      console.error('AI examples error:', error);
      res.status(500).json({ error: getErrorMessage(error) });
    }
  });

  // 4. Explain collocations & phrasal verbs
  app.post('/api/ai/collocations', async (req, res) => {
    try {
      const { query } = req.body as { query?: string };
      if (!query || typeof query !== 'string' || !query.trim()) {
        res.status(400).json({ error: 'Vui lòng nhập từ gốc hoặc cụm động từ cần tra cứu.' });
        return;
      }

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Phân tích các collocations (cụm từ cố định) và phrasal verbs (cụm động từ) quan trọng nhất xoay quanh "${query.trim()}".`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              baseTerm: { type: Type.STRING },
              overview: { type: Type.STRING },
              collocations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    phrase: { type: Type.STRING },
                    meaningVi: { type: Type.STRING },
                    exampleEn: { type: Type.STRING },
                    exampleVi: { type: Type.STRING },
                  },
                },
              },
              phrasalVerbs: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    phrase: { type: Type.STRING },
                    meaningVi: { type: Type.STRING },
                    exampleEn: { type: Type.STRING },
                    exampleVi: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (error) {
      console.error('AI collocations error:', error);
      res.status(500).json({ error: getErrorMessage(error) });
    }
  });

  // 5. Generate interactive quiz from learned words or topic
  app.post('/api/ai/quiz', async (req, res) => {
    try {
      const { words, count = 5 } = req.body as {
        words?: Array<{ word: string; meaningVi: string; partOfSpeech?: string }>;
        count?: number;
      };
      if (!words || !Array.isArray(words) || words.length === 0) {
        res.status(400).json({ error: 'Cần ít nhất 1 từ vựng để tạo bài kiểm tra AI.' });
        return;
      }

      const safeCount = Math.min(Math.max(Number(count) || 5, 3), 10);
      const wordListText = words
        .slice(0, 25)
        .map((w) => `${w.word} (${w.partOfSpeech ?? 'vocab'}: ${w.meaningVi})`)
        .join('; ');

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Tạo ${safeCount} câu hỏi trắc nghiệm tiếng Anh thông minh (kết hợp chọn nghĩa, điền từ vào câu ngữ cảnh, và chọn collocation đúng) dựa trên danh sách từ vựng sau: ${wordListText}. Đảm bảo chỉ có 1 đáp án đúng duy nhất và có giải thích tiếng Việt rõ ràng.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    targetWord: { type: Type.STRING },
                    questionType: { type: Type.STRING },
                    prompt: { type: Type.STRING },
                    options: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    correctIndex: { type: Type.INTEGER },
                    explanationVi: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (error) {
      console.error('AI quiz error:', error);
      res.status(500).json({ error: getErrorMessage(error) });
    }
  });

  // 6. General AI Tutor Chat
  app.post('/api/ai/chat', async (req, res) => {
    try {
      const { messages, learnedSummary } = req.body as {
        messages?: Array<{ role: 'user' | 'model'; text: string }>;
        learnedSummary?: string;
      };
      if (!messages || !Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: 'Tin nhắn không được để trống.' });
        return;
      }

      const ai = getGeminiClient();
      const lastMessage = messages[messages.length - 1];
      const historyContext = messages
        .slice(0, -1)
        .slice(-8)
        .map((m) => `${m.role === 'user' ? 'Học viên' : 'Gia sư'}: ${m.text}`)
        .join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `${historyContext ? `Lịch sử hội thoại gần đây:\n${historyContext}\n\n` : ''}Câu hỏi hiện tại của học viên: ${lastMessage.text}`,
        config: {
          systemInstruction: `Bạn là trợ lý từ vựng tiếng Anh thông minh của TOLINE.VOCAB. Trả lời bằng tiếng Việt rõ ràng, súc tích, thân thiện, luôn kèm ví dụ tiếng Anh chuẩn xác và giải thích ngắn gọn.${learnedSummary ? ` Thông tin học tập hiện tại của học viên: ${learnedSummary}` : ''}`,
        },
      });

      res.json({ reply: response.text ?? '' });
    } catch (error) {
      console.error('AI chat error:', error);
      res.status(500).json({ error: getErrorMessage(error) });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TOLINE.VOCAB server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
