import React, { useEffect, useState } from 'react';
import {
  BookOpenCheck,
  CheckCircle2,
  GitCompareArrows,
  Layers,
  Loader2,
  MessageSquareText,
  Plus,
  Send,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import { CEFR_LEVELS, VOCAB_TOPICS } from '../data/sampleVocab';
import { CefrLevel } from '../types/vocab';
import { useVocaby } from '../context/VocabyContext';
import { playPronunciation } from '../utils/audio';

type AiToolTab = 'explain' | 'confusable' | 'examples' | 'collocations' | 'quiz' | 'chat';

interface ExplainResult {
  word?: string;
  ipa?: string;
  partOfSpeech?: string;
  cefrEstimate?: string;
  meaningVi?: string;
  definitionEn?: string;
  nuanceAndRegister?: string;
  memoryTip?: string;
  examples?: Array<{ en: string; vi: string }>;
  collocations?: string[];
  synonyms?: string[];
}

interface ConfusableResult {
  title?: string;
  coreDifference?: string;
  items?: Array<{
    word: string;
    ipa: string;
    partOfSpeech: string;
    meaningVi: string;
    usageRule: string;
    exampleEn: string;
    exampleVi: string;
  }>;
  commonMistake?: string;
  quickTip?: string;
}

interface ExamplesResult {
  word?: string;
  sentences?: Array<{
    contextLabel: string;
    en: string;
    vi: string;
    note: string;
  }>;
}

interface CollocationsResult {
  baseTerm?: string;
  overview?: string;
  collocations?: Array<{
    phrase: string;
    meaningVi: string;
    exampleEn: string;
    exampleVi: string;
  }>;
  phrasalVerbs?: Array<{
    phrase: string;
    meaningVi: string;
    exampleEn: string;
    exampleVi: string;
  }>;
}

interface AiQuizResult {
  title?: string;
  questions?: Array<{
    targetWord: string;
    questionType: string;
    prompt: string;
    options: string[];
    correctIndex: number;
    explanationVi: string;
  }>;
}

interface AiAssistantProps {
  initialWord?: string;
  onClearInitialWord?: () => void;
}

export const AiAssistant: React.FC<AiAssistantProps> = ({ initialWord, onClearInitialWord }) => {
  const { allWords, progressMap, profile, addCustomWord, recordQuizResult } = useVocaby();
  const [activeTool, setActiveTool] = useState<AiToolTab>('explain');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Explain
  const [explainInput, setExplainInput] = useState('');
  const [explainResult, setExplainResult] = useState<ExplainResult | null>(null);

  // Confusable
  const [confusableInput, setConfusableInput] = useState('affect vs effect');
  const [confusableResult, setConfusableResult] = useState<ConfusableResult | null>(null);

  // Examples
  const [exampleWord, setExampleWord] = useState('');
  const [exampleTopic, setExampleTopic] = useState<string>('Business');
  const [exampleCefr, setExampleCefr] = useState<CefrLevel>('B2');
  const [examplesResult, setExamplesResult] = useState<ExamplesResult | null>(null);

  // Collocations
  const [collocInput, setCollocInput] = useState('make');
  const [collocResult, setCollocResult] = useState<CollocationsResult | null>(null);

  // AI Quiz
  const [quizCount, setQuizCount] = useState(5);
  const [quizResult, setQuizResult] = useState<AiQuizResult | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  // Chat
  const [chatInput, setChatInput] = useState('');
  const [chatHistory, setChatHistory] = useState<Array<{ role: 'user' | 'model'; text: string }>>([
    {
      role: 'model',
      text: 'Xin chào! Mình là trợ lý từ vựng TOLINE.VOCAB. Bạn muốn hỏi sắc thái từ vựng, mẹo nhớ nhanh hay cách dùng cụm từ nào hôm nay?',
    },
  ]);

  const callAiEndpoint = async <T,>(url: string, body: unknown): Promise<T> => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Không thể kết nối tới trợ lý AI.');
      }
      return data as T;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Lỗi kết nối AI.';
      setErrorMsg(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const runExplain = async (targetWord: string) => {
    if (!targetWord.trim()) return;
    setSavedNotice(null);
    const data = await callAiEndpoint<ExplainResult>('/api/ai/explain', {
      word: targetWord.trim(),
    });
    setExplainResult(data);
  };

  useEffect(() => {
    if (initialWord && initialWord.trim()) {
      setActiveTool('explain');
      setExplainInput(initialWord);
      runExplain(initialWord).catch(() => {});
      onClearInitialWord?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialWord]);

  const runConfusable = async (pair = confusableInput) => {
    if (!pair.trim()) return;
    setConfusableInput(pair);
    const data = await callAiEndpoint<ConfusableResult>('/api/ai/confusable', {
      words: pair.trim(),
    });
    setConfusableResult(data);
  };

  const runExamples = async () => {
    if (!exampleWord.trim()) return;
    const data = await callAiEndpoint<ExamplesResult>('/api/ai/examples', {
      word: exampleWord.trim(),
      topic: exampleTopic,
      cefr: exampleCefr,
    });
    setExamplesResult(data);
  };

  const runCollocations = async (term = collocInput) => {
    if (!term.trim()) return;
    setCollocInput(term);
    const data = await callAiEndpoint<CollocationsResult>('/api/ai/collocations', {
      query: term.trim(),
    });
    setCollocResult(data);
  };

  const runGenerateQuiz = async () => {
    const learnedIds = new Set(
      Object.values(progressMap)
        .filter((p) => p.status !== 'new')
        .map((p) => p.wordId)
    );
    const learnedWords = allWords.filter((w) => learnedIds.has(w.id));
    const sourceWords = learnedWords.length >= 3 ? learnedWords : allWords.slice(0, 12);
    setQuizAnswers({});
    setQuizSubmitted(false);
    const data = await callAiEndpoint<AiQuizResult>('/api/ai/quiz', {
      words: sourceWords.slice(0, 20).map((w) => ({
        word: w.word,
        meaningVi: w.meaningVi,
        partOfSpeech: w.partOfSpeech,
      })),
      count: quizCount,
    });
    setQuizResult(data);
  };

  const handleSubmitAiQuiz = async () => {
    if (!quizResult?.questions?.length || quizSubmitted) return;
    setQuizSubmitted(true);
    const score = quizResult.questions.reduce(
      (acc, q, idx) => (quizAnswers[idx] === q.correctIndex ? acc + 1 : acc),
      0
    );
    await recordQuizResult('AI Quiz', 'Learned Words', score, quizResult.questions.length);
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || loading) return;
    const nextMessages = [...chatHistory, { role: 'user' as const, text: chatInput.trim() }];
    setChatHistory(nextMessages);
    setChatInput('');
    try {
      const learnedCount = Object.values(progressMap).filter((p) => p.status !== 'new').length;
      const data = await callAiEndpoint<{ reply: string }>('/api/ai/chat', {
        messages: nextMessages,
        learnedSummary: `Đã học ${learnedCount} từ, streak ${profile.streakCount} ngày.`,
      });
      setChatHistory((prev) => [...prev, { role: 'model', text: data.reply }]);
    } catch {
      // Error displayed via errorMsg banner
    }
  };

  const handleSaveExplainedWord = async () => {
    if (!explainResult?.word || !explainResult?.meaningVi) return;
    const rawCefr = (explainResult.cefrEstimate ?? 'B2').toUpperCase();
    const cefr: CefrLevel = CEFR_LEVELS.includes(rawCefr as CefrLevel)
      ? (rawCefr as CefrLevel)
      : 'B2';
    await addCustomWord({
      word: explainResult.word,
      ipa: explainResult.ipa ?? '',
      partOfSpeech: explainResult.partOfSpeech ?? 'noun',
      meaningVi: explainResult.meaningVi,
      definitionEn: explainResult.definitionEn ?? '',
      topic: 'Education',
      cefr,
      deckId: '',
      exampleEn: explainResult.examples?.[0]?.en ?? '',
      exampleVi: explainResult.examples?.[0]?.vi ?? '',
      synonyms: explainResult.synonyms ?? [],
      antonyms: [],
      collocations: explainResult.collocations ?? [],
      wordFamily: [],
      note: explainResult.memoryTip ?? '',
      isFavorite: true,
    });
    setSavedNotice(`Đã lưu “${explainResult.word}” vào My Vocabulary!`);
  };

  const TOOLS: Array<{
    id: AiToolTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'explain', label: 'Giải thích từ', icon: BookOpenCheck },
    { id: 'confusable', label: 'Phân biệt từ dễ nhầm', icon: GitCompareArrows },
    { id: 'examples', label: 'Tạo ví dụ', icon: Sparkles },
    { id: 'collocations', label: 'Collocations & Phrasal Verbs', icon: Layers },
    { id: 'quiz', label: 'Tạo Quiz từ đã học', icon: CheckCircle2 },
    { id: 'chat', label: 'Hỏi đáp AI', icon: MessageSquareText },
  ];

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="pb-5 border-b border-[#E8DFCE] dark:border-[#342C24]">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
          AI Vocabulary Assistant
        </h1>
        <p className="text-sm text-[#6E655B] dark:text-[#A69B8E] mt-1">
          Giải thích sắc thái từ vựng, phân biệt cặp từ dễ nhầm, tạo ví dụ ngữ cảnh và sinh bài kiểm tra cá nhân hóa.
        </p>
      </div>

      {/* Tool Selector */}
      <div className="flex flex-wrap gap-2">
        {TOOLS.map((t) => {
          const Icon = t.icon;
          const active = activeTool === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setActiveTool(t.id);
                setErrorMsg(null);
              }}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#F6D878] border-[#E6C55E] text-[#2B2520] font-semibold'
                  : 'bg-white dark:bg-[#211C17] border-[#E8DFCE] dark:border-[#342C24] text-[#5C5349] dark:text-[#BFB5A7] hover:border-[#D6B146]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 px-4 py-3 text-xs text-rose-700 dark:text-rose-300">
          {errorMsg}
        </div>
      )}

      {/* 1. Explain Word */}
      {activeTool === 'explain' && (
        <div className="space-y-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runExplain(explainInput);
            }}
            className="rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-5 flex flex-col sm:flex-row gap-3"
          >
            <input
              value={explainInput}
              onChange={(e) => setExplainInput(e.target.value)}
              placeholder="Nhập từ tiếng Anh cần giải thích (vd: ubiquitous, resilience, procrastinate)..."
              className="flex-1 h-11 px-4 rounded-xl bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24] text-sm focus:outline-none focus:border-[#D6B146]"
            />
            <button
              type="submit"
              disabled={loading || !explainInput.trim()}
              className="h-11 px-5 rounded-xl bg-[#F6D878] text-[#2B2520] text-sm font-semibold hover:brightness-95 disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>Phân tích từ</span>
            </button>
          </form>

          {explainResult && (
            <div className="rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#EFE7D6] dark:border-[#342C24]">
                <div>
                  <p className="text-xs text-[#7B7064] dark:text-[#A69B8E]">
                    {explainResult.cefrEstimate} · {explainResult.partOfSpeech}
                  </p>
                  <div className="flex items-baseline gap-3 mt-1">
                    <h2 className="font-display text-3xl font-bold">{explainResult.word}</h2>
                    <span className="font-mono-tabular text-sm text-[#7B7064] dark:text-[#A69B8E]">
                      {explainResult.ipa}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      explainResult.word && playPronunciation(explainResult.word, profile.preferredAccent)
                    }
                    className="px-3.5 py-2 rounded-xl bg-[#FAF5E8] dark:bg-[#2A231C] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Nghe</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveExplainedWord}
                    className="px-3.5 py-2 rounded-xl bg-[#F6D878] text-[#2B2520] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Lưu vào My Vocabulary</span>
                  </button>
                </div>
              </div>

              {savedNotice && (
                <p className="text-xs text-emerald-700 dark:text-emerald-400">{savedNotice}</p>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <p className="text-xs font-medium text-[#7B7064] dark:text-[#A69B8E]">Nghĩa tiếng Việt</p>
                  <p className="text-lg font-semibold mt-1">{explainResult.meaningVi}</p>
                  <p className="text-sm text-[#5C5349] dark:text-[#BFB5A7] mt-2 leading-relaxed">
                    {explainResult.definitionEn}
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="rounded-xl bg-[#FAF5E8] dark:bg-[#191511] p-4">
                    <p className="text-xs font-semibold mb-1">Sắc thái &amp; Ngữ cảnh dùng</p>
                    <p className="text-xs text-[#5C5349] dark:text-[#BFB5A7] leading-relaxed">
                      {explainResult.nuanceAndRegister}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#FAF5E8] dark:bg-[#191511] p-4">
                    <p className="text-xs font-semibold mb-1">Mẹo ghi nhớ nhanh</p>
                    <p className="text-xs text-[#5C5349] dark:text-[#BFB5A7] leading-relaxed">
                      {explainResult.memoryTip}
                    </p>
                  </div>
                </div>
              </div>

              {explainResult.examples && explainResult.examples.length > 0 && (
                <div className="space-y-2.5 pt-3 border-t border-[#EFE7D6] dark:border-[#342C24]">
                  <p className="text-xs font-semibold text-[#7B7064] dark:text-[#A69B8E]">Ví dụ minh họa</p>
                  {explainResult.examples.map((ex, i) => (
                    <div
                      key={i}
                      className="rounded-xl bg-[#FAF5E8] dark:bg-[#191511] p-3.5 flex items-start justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-medium">“{ex.en}”</p>
                        <p className="text-xs text-[#6E655B] dark:text-[#A69B8E] mt-1">{ex.vi}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => playPronunciation(ex.en, profile.preferredAccent, false)}
                        aria-label="Nghe câu ví dụ"
                        className="p-2 rounded-lg hover:bg-[#EFE7D6] dark:hover:bg-[#2A231C] shrink-0 cursor-pointer"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 text-xs text-[#5C5349] dark:text-[#BFB5A7]">
                <p>
                  <strong>Collocations:</strong> {explainResult.collocations?.join(' · ') || '—'}
                </p>
                <p>
                  <strong>Synonyms:</strong> {explainResult.synonyms?.join(' · ') || '—'}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 2. Confusable Words */}
      {activeTool === 'confusable' && (
        <div className="space-y-5">
          <div className="rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-5 space-y-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                runConfusable();
              }}
              className="flex flex-col sm:flex-row gap-3"
            >
              <input
                value={confusableInput}
                onChange={(e) => setConfusableInput(e.target.value)}
                placeholder="Nhập cặp từ dễ nhầm (vd: adapt vs adopt, complement vs compliment)..."
                className="flex-1 h-11 px-4 rounded-xl bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24] text-sm"
              />
              <button
                type="submit"
                disabled={loading || !confusableInput.trim()}
                className="h-11 px-5 rounded-xl bg-[#F6D878] text-[#2B2520] text-sm font-semibold hover:brightness-95 disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>So sánh chi tiết</span>
              </button>
            </form>
            <div className="flex flex-wrap gap-2 text-xs">
              {['affect vs effect', 'empathy vs sympathy', 'adapt vs adopt', 'economic vs economical'].map(
                (pair) => (
                  <button
                    key={pair}
                    type="button"
                    onClick={() => runConfusable(pair)}
                    className="px-3 py-1 rounded-lg bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24] hover:border-[#D6B146] cursor-pointer"
                  >
                    {pair}
                  </button>
                )
              )}
            </div>
          </div>

          {confusableResult && (
            <div className="rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-6 space-y-5">
              <div>
                <h2 className="font-display text-xl font-bold">{confusableResult.title}</h2>
                <p className="text-sm text-[#5C5349] dark:text-[#BFB5A7] mt-1">
                  {confusableResult.coreDifference}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {confusableResult.items?.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24] p-4 space-y-2"
                  >
                    <div className="flex items-baseline justify-between">
                      <span className="font-display text-lg font-bold">{item.word}</span>
                      <span className="font-mono-tabular text-xs text-[#7B7064] dark:text-[#A69B8E]">
                        {item.ipa} · {item.partOfSpeech}
                      </span>
                    </div>
                    <p className="text-sm font-semibold">{item.meaningVi}</p>
                    <p className="text-xs text-[#5C5349] dark:text-[#BFB5A7]">{item.usageRule}</p>
                    <div className="pt-2 border-t border-[#E8DFCE] dark:border-[#342C24] text-xs">
                      <p className="font-medium">“{item.exampleEn}”</p>
                      <p className="text-[#6E655B] dark:text-[#A69B8E] mt-0.5">{item.exampleVi}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-2 border-t border-[#EFE7D6] dark:border-[#342C24]">
                <p>
                  <strong>Lỗi thường gặp:</strong> {confusableResult.commonMistake}
                </p>
                <p>
                  <strong>Mẹo phân biệt nhanh:</strong> {confusableResult.quickTip}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. Generate Examples */}
      {activeTool === 'examples' && (
        <div className="space-y-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runExamples();
            }}
            className="rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-5 grid grid-cols-1 sm:grid-cols-12 gap-3"
          >
            <input
              value={exampleWord}
              onChange={(e) => setExampleWord(e.target.value)}
              placeholder="Nhập từ cần tạo câu ví dụ (vd: leverage)..."
              className="sm:col-span-6 h-11 px-4 rounded-xl bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24] text-sm"
            />
            <select
              value={exampleTopic}
              onChange={(e) => setExampleTopic(e.target.value)}
              className="sm:col-span-2 h-11 px-3 rounded-xl bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24] text-xs font-medium"
            >
              {VOCAB_TOPICS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <select
              value={exampleCefr}
              onChange={(e) => setExampleCefr(e.target.value as CefrLevel)}
              className="sm:col-span-2 h-11 px-3 rounded-xl bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24] text-xs font-mono-tabular"
            >
              {CEFR_LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={loading || !exampleWord.trim()}
              className="sm:col-span-2 h-11 px-4 rounded-xl bg-[#F6D878] text-[#2B2520] text-sm font-semibold hover:brightness-95 disabled:opacity-50 inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Tạo ví dụ</span>
            </button>
          </form>

          {examplesResult?.sentences && (
            <div className="rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-6 space-y-3">
              <h2 className="font-display text-lg font-bold">
                Ví dụ ngữ cảnh cho “{examplesResult.word}”
              </h2>
              {examplesResult.sentences.map((s, idx) => (
                <div
                  key={idx}
                  className="rounded-xl bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24] p-4 flex items-start justify-between gap-3"
                >
                  <div className="space-y-1">
                    <span className="text-xs font-semibold text-[#9A7414] dark:text-[#F6D878]">
                      {s.contextLabel}
                    </span>
                    <p className="text-sm font-medium">“{s.en}”</p>
                    <p className="text-xs text-[#6E655B] dark:text-[#A69B8E]">{s.vi}</p>
                    {s.note && <p className="text-xs text-[#7B7064] dark:text-[#A69B8E]">Lưu ý: {s.note}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => playPronunciation(s.en, profile.preferredAccent, false)}
                    aria-label="Nghe câu ví dụ"
                    className="p-2 rounded-lg hover:bg-[#EFE7D6] dark:hover:bg-[#2A231C] shrink-0 cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 4. Collocations & Phrasal Verbs */}
      {activeTool === 'collocations' && (
        <div className="space-y-5">
          <div className="rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-5 space-y-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                runCollocations();
              }}
              className="flex flex-col sm:flex-row gap-3"
            >
              <input
                value={collocInput}
                onChange={(e) => setCollocInput(e.target.value)}
                placeholder="Nhập động từ hoặc danh từ gốc (vd: make, take, decision, put)..."
                className="flex-1 h-11 px-4 rounded-xl bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24] text-sm"
              />
              <button
                type="submit"
                disabled={loading || !collocInput.trim()}
                className="h-11 px-5 rounded-xl bg-[#F6D878] text-[#2B2520] text-sm font-semibold hover:brightness-95 disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Tra cụm từ</span>
              </button>
            </form>
            <div className="flex flex-wrap gap-2 text-xs">
              {['make', 'take', 'bring', 'decision', 'habit'].map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => runCollocations(term)}
                  className="px-3 py-1 rounded-lg bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24] hover:border-[#D6B146] cursor-pointer"
                >
                  {term}
                </button>
              ))}
            </div>
          </div>

          {collocResult && (
            <div className="rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-6 space-y-6">
              <div>
                <h2 className="font-display text-xl font-bold">
                  Collocations &amp; Phrasal Verbs với “{collocResult.baseTerm}”
                </h2>
                <p className="text-sm text-[#5C5349] dark:text-[#BFB5A7] mt-1">
                  {collocResult.overview}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#7B7064] dark:text-[#A69B8E]">
                    Collocations tiêu biểu
                  </h3>
                  {collocResult.collocations?.map((c, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24] p-3.5"
                    >
                      <p className="font-semibold text-sm">{c.phrase}</p>
                      <p className="text-xs text-[#9A7414] dark:text-[#F6D878] mt-0.5">{c.meaningVi}</p>
                      <p className="text-xs text-[#5C5349] dark:text-[#BFB5A7] mt-1.5">
                        “{c.exampleEn}”
                      </p>
                      <p className="text-xs text-[#6E655B] dark:text-[#A69B8E]">{c.exampleVi}</p>
                    </div>
                  ))}
                </div>

                <div className="space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#7B7064] dark:text-[#A69B8E]">
                    Phrasal Verbs thường gặp
                  </h3>
                  {collocResult.phrasalVerbs?.map((p, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24] p-3.5"
                    >
                      <p className="font-semibold text-sm">{p.phrase}</p>
                      <p className="text-xs text-[#9A7414] dark:text-[#F6D878] mt-0.5">{p.meaningVi}</p>
                      <p className="text-xs text-[#5C5349] dark:text-[#BFB5A7] mt-1.5">
                        “{p.exampleEn}”
                      </p>
                      <p className="text-xs text-[#6E655B] dark:text-[#A69B8E]">{p.exampleVi}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 5. Generate Quiz from Learned Words */}
      {activeTool === 'quiz' && (
        <div className="space-y-5">
          <div className="rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display font-semibold text-base">
                Tạo đề luyện tập thông minh từ danh sách từ bạn đã học
              </h2>
              <p className="text-xs text-[#6E655B] dark:text-[#A69B8E] mt-0.5">
                AI tự động biến đổi câu ngữ cảnh, chọn collocation và giải thích đáp án tiếng Việt.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <select
                value={quizCount}
                onChange={(e) => setQuizCount(Number(e.target.value))}
                className="h-10 px-3 rounded-xl bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24] text-xs font-mono-tabular"
              >
                <option value={4}>4 câu</option>
                <option value={5}>5 câu</option>
                <option value={8}>8 câu</option>
              </select>
              <button
                type="button"
                disabled={loading}
                onClick={runGenerateQuiz}
                className="h-10 px-4 rounded-xl bg-[#F6D878] text-[#2B2520] text-xs font-semibold hover:brightness-95 disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                <span>Tạo Quiz AI</span>
              </button>
            </div>
          </div>

          {quizResult?.questions && (
            <div className="rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-6 space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-[#EFE7D6] dark:border-[#342C24]">
                <h3 className="font-display text-lg font-bold">{quizResult.title || 'Bài kiểm tra AI'}</h3>
                {quizSubmitted && (
                  <span className="font-mono-tabular text-sm font-bold text-[#9A7414] dark:text-[#F6D878]">
                    Điểm:{' '}
                    {quizResult.questions.reduce(
                      (acc, q, idx) => (quizAnswers[idx] === q.correctIndex ? acc + 1 : acc),
                      0
                    )}
                    /{quizResult.questions.length}
                  </span>
                )}
              </div>

              <div className="space-y-6">
                {quizResult.questions.map((q, qIdx) => {
                  const chosen = quizAnswers[qIdx];
                  return (
                    <div key={qIdx} className="space-y-3">
                      <p className="text-sm font-semibold">
                        Câu {qIdx + 1}: {q.prompt}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {q.options.map((opt, oIdx) => {
                          const isSelected = chosen === oIdx;
                          const isCorrect = oIdx === q.correctIndex;
                          let cls =
                            'bg-[#FAF5E8] dark:bg-[#191511] border-[#E8DFCE] dark:border-[#342C24] hover:border-[#D6B146]';
                          if (quizSubmitted) {
                            if (isCorrect) {
                              cls =
                                'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-500 text-emerald-800 dark:text-emerald-300';
                            } else if (isSelected) {
                              cls =
                                'bg-rose-50 dark:bg-rose-950/30 border-rose-500 text-rose-800 dark:text-rose-300';
                            }
                          } else if (isSelected) {
                            cls = 'bg-[#F6D878] border-[#D6B146] text-[#2B2520] font-semibold';
                          }
                          return (
                            <button
                              key={oIdx}
                              type="button"
                              disabled={quizSubmitted}
                              onClick={() => setQuizAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                              className={`p-3.5 rounded-xl border text-left text-xs transition-colors cursor-pointer ${cls}`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>

                      {quizSubmitted && (
                        <div className="flex items-start gap-2 text-xs text-[#5C5349] dark:text-[#BFB5A7] bg-[#FAF5E8] dark:bg-[#191511] rounded-xl p-3">
                          {chosen === q.correctIndex ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                          )}
                          <span>{q.explanationVi}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {!quizSubmitted && (
                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={handleSubmitAiQuiz}
                    className="px-5 py-2.5 rounded-xl bg-[#F6D878] text-[#2B2520] text-sm font-semibold hover:brightness-95 cursor-pointer"
                  >
                    Nộp bài &amp; Xem giải thích
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 6. Free Tutor Chat */}
      {activeTool === 'chat' && (
        <div className="rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] flex flex-col h-[520px]">
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {chatHistory.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-[#F6D878] text-[#2B2520]'
                      : 'bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24]'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="rounded-2xl px-4 py-3 bg-[#FAF5E8] dark:bg-[#191511] text-xs text-[#6E655B] inline-flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Trợ lý đang soạn câu trả lời...</span>
                </div>
              </div>
            )}
          </div>

          <form
            onSubmit={handleSendChat}
            className="p-4 border-t border-[#EFE7D6] dark:border-[#342C24] flex items-center gap-2.5"
          >
            <input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Hỏi bất kỳ điều gì về từ vựng, ngữ pháp, cách dùng tự nhiên..."
              className="flex-1 h-11 px-4 rounded-xl bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24] text-sm focus:outline-none focus:border-[#D6B146]"
            />
            <button
              type="submit"
              disabled={loading || !chatInput.trim()}
              className="h-11 px-4 rounded-xl bg-[#F6D878] text-[#2B2520] font-semibold text-sm inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Gửi</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
