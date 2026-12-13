import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Headphones,
  Keyboard,
  Link2,
  PenLine,
  RotateCcw,
  Volume2,
  XCircle,
} from 'lucide-react';
import { VOCAB_TOPICS } from '../data/sampleVocab';
import { VocabWord } from '../types/vocab';
import { useVocaby } from '../context/VocabyContext';
import { playPronunciation } from '../utils/audio';

type PracticeMode = 'mcq' | 'fill' | 'match' | 'listening' | 'typing';

interface QuestionItem {
  target: VocabWord;
  options: VocabWord[];
  maskedSentence: string;
}

interface AnswerRecord {
  word: VocabWord;
  userAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function maskWordInSentence(sentence: string, word: string): string {
  if (!sentence) return `Please use “_____” correctly in context.`;
  const regex = new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\w*\\b`, 'gi');
  if (regex.test(sentence)) {
    return sentence.replace(regex, '_____');
  }
  return `${sentence} (Điền từ: _____)`;
}

export const PracticeQuiz: React.FC = () => {
  const { allWords, profile, recordQuizResult, recordWordReview } = useVocaby();
  const [mode, setMode] = useState<PracticeMode>('mcq');
  const [topicFilter, setTopicFilter] = useState<string>('All');
  const [questionCount, setQuestionCount] = useState<number>(5);

  const [sessionActive, setSessionActive] = useState(false);
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [textInput, setTextInput] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [answers, setAnswers] = useState<AnswerRecord[]>([]);
  const [finished, setFinished] = useState(false);

  // Matching mode state
  const [matchWords, setMatchWords] = useState<VocabWord[]>([]);
  const [matchMeanings, setMatchMeanings] = useState<VocabWord[]>([]);
  const [pickedWordId, setPickedWordId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [matchMistakes, setMatchMistakes] = useState(0);
  const [matchFlashError, setMatchFlashError] = useState<string | null>(null);

  const pool = useMemo(() => {
    const filtered =
      topicFilter === 'All' ? allWords : allWords.filter((w) => w.topic === topicFilter);
    return filtered.length >= 4 ? filtered : allWords;
  }, [allWords, topicFilter]);

  const startSession = (chosenMode: PracticeMode = mode) => {
    setMode(chosenMode);
    setFinished(false);
    setAnswers([]);
    setCurrentIdx(0);
    setSelectedChoice(null);
    setTextInput('');
    setShowHint(false);

    if (chosenMode === 'match') {
      const subset = shuffle(pool).slice(0, Math.min(5, pool.length));
      setMatchWords(subset);
      setMatchMeanings(shuffle(subset));
      setPickedWordId(null);
      setMatchedIds([]);
      setMatchMistakes(0);
      setMatchFlashError(null);
      setSessionActive(true);
      return;
    }

    const targets = shuffle(pool).slice(0, Math.min(questionCount, pool.length));
    const built: QuestionItem[] = targets.map((target) => {
      const distractors = shuffle(allWords.filter((w) => w.id !== target.id)).slice(0, 3);
      return {
        target,
        options: shuffle([target, ...distractors]),
        maskedSentence: maskWordInSentence(target.exampleEn, target.word),
      };
    });
    setQuestions(built);
    setSessionActive(true);

    if (chosenMode === 'listening' && built[0]) {
      playPronunciation(built[0].target.word, profile.preferredAccent);
    }
  };

  const currentQuestion = questions[currentIdx] ?? null;

  const submitChoice = async (choiceId: string, choiceLabel: string) => {
    if (!currentQuestion || selectedChoice !== null) return;
    setSelectedChoice(choiceId);
    const isCorrect = choiceId === currentQuestion.target.id;
    const correctLabel =
      mode === 'mcq' ? currentQuestion.target.meaningVi : currentQuestion.target.word;

    setAnswers((prev) => [
      ...prev,
      {
        word: currentQuestion.target,
        userAnswer: choiceLabel,
        correctAnswer: correctLabel,
        isCorrect,
      },
    ]);
    await recordWordReview(currentQuestion.target, isCorrect ? 'good' : 'again');
  };

  const submitTypedAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentQuestion || selectedChoice !== null || !textInput.trim()) return;
    const normalizedInput = textInput.trim().toLowerCase();
    const expected = currentQuestion.target.word.trim().toLowerCase();
    const isCorrect = normalizedInput === expected;
    setSelectedChoice(isCorrect ? 'correct' : 'wrong');

    setAnswers((prev) => [
      ...prev,
      {
        word: currentQuestion.target,
        userAnswer: textInput.trim(),
        correctAnswer: currentQuestion.target.word,
        isCorrect,
      },
    ]);
    await recordWordReview(currentQuestion.target, isCorrect ? 'good' : 'again');
  };

  const goToNextQuestion = async () => {
    const nextIdx = currentIdx + 1;
    if (nextIdx >= questions.length) {
      const score = answers.filter((a) => a.isCorrect).length;
      const modeName =
        mode === 'mcq'
          ? 'Multiple Choice'
          : mode === 'fill'
            ? 'Fill in the Blank'
            : mode === 'listening'
              ? 'Listening'
              : 'Write Word';
      await recordQuizResult(modeName, topicFilter, score, questions.length);
      setFinished(true);
    } else {
      setCurrentIdx(nextIdx);
      setSelectedChoice(null);
      setTextInput('');
      setShowHint(false);
      if (mode === 'listening' && questions[nextIdx]) {
        playPronunciation(questions[nextIdx].target.word, profile.preferredAccent);
      }
    }
  };

  const handleMeaningPick = async (meaningWord: VocabWord) => {
    if (!pickedWordId || matchedIds.includes(meaningWord.id)) return;
    if (pickedWordId === meaningWord.id) {
      const nextMatched = [...matchedIds, meaningWord.id];
      setMatchedIds(nextMatched);
      setPickedWordId(null);
      setMatchFlashError(null);
      await recordWordReview(meaningWord, 'good');

      if (nextMatched.length === matchWords.length) {
        const finalScore = Math.max(0, matchWords.length - matchMistakes);
        await recordQuizResult('Word Matching', topicFilter, finalScore, matchWords.length);
        setAnswers(
          matchWords.map((w) => ({
            word: w,
            userAnswer: w.meaningVi,
            correctAnswer: w.meaningVi,
            isCorrect: true,
          }))
        );
        setFinished(true);
      }
    } else {
      setMatchMistakes((m) => m + 1);
      setMatchFlashError(`Chưa khớp rồi — hãy thử nối lại từ vừa chọn.`);
      setPickedWordId(null);
    }
  };

  const MODE_CARDS: Array<{
    id: PracticeMode;
    title: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: 'mcq',
      title: 'Trắc nghiệm chọn nghĩa',
      desc: 'Đọc từ tiếng Anh và chọn nghĩa tiếng Việt chính xác.',
      icon: ClipboardCheck,
    },
    {
      id: 'fill',
      title: 'Điền từ vào chỗ trống',
      desc: 'Hoàn thiện câu ví dụ thực tế bằng từ vựng phù hợp.',
      icon: PenLine,
    },
    {
      id: 'match',
      title: 'Nối từ với nghĩa',
      desc: 'Ghép 5 cặp từ tiếng Anh và nghĩa tiếng Việt tương ứng.',
      icon: Link2,
    },
    {
      id: 'listening',
      title: 'Nghe và chọn từ',
      desc: 'Nghe phát âm chuẩn US/UK và chọn đúng từ vừa nghe.',
      icon: Headphones,
    },
    {
      id: 'typing',
      title: 'Viết từ theo nghĩa Việt',
      desc: 'Nhìn nghĩa tiếng Việt & loại từ, gõ lại chính xác từ tiếng Anh.',
      icon: Keyboard,
    },
  ];

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E8DFCE] dark:border-[#342C24]">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            Practice &amp; Quiz
          </h1>
          <p className="text-sm text-[#6E655B] dark:text-[#A69B8E] mt-1">
            5 chế độ luyện tập toàn diện với chấm điểm tự động và giải thích đáp án chi tiết.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={topicFilter}
            onChange={(e) => setTopicFilter(e.target.value)}
            aria-label="Chọn chủ đề luyện tập"
            className="h-10 px-3 rounded-xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] text-xs font-medium"
          >
            <option value="All">Tất cả chủ đề</option>
            {VOCAB_TOPICS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={questionCount}
            onChange={(e) => setQuestionCount(Number(e.target.value))}
            aria-label="Số lượng câu hỏi"
            className="h-10 px-3 rounded-xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] text-xs font-medium font-mono-tabular"
          >
            <option value={5}>5 câu</option>
            <option value={10}>10 câu</option>
          </select>
        </div>
      </div>

      {/* Mode Selector */}
      {!sessionActive && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {MODE_CARDS.map((card) => {
            const Icon = card.icon;
            const isSelected = mode === card.id;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => startSession(card.id)}
                className={`text-left rounded-2xl p-5 border transition-colors cursor-pointer flex flex-col justify-between gap-4 ${
                  isSelected
                    ? 'bg-[#FAF5E8] dark:bg-[#26201A] border-[#D6B146]'
                    : 'bg-white dark:bg-[#211C17] border-[#E8DFCE] dark:border-[#342C24] hover:border-[#D6B146]'
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-[#F6D878] text-[#2B2520] flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display font-semibold text-base">{card.title}</h2>
                  <p className="text-xs text-[#6E655B] dark:text-[#A69B8E] mt-1 leading-relaxed">
                    {card.desc}
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#9A7414] dark:text-[#F6D878]">
                  Bắt đầu luyện tập →
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Active Quiz Session */}
      {sessionActive && !finished && mode === 'match' && (
        <div className="rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display font-semibold text-lg">Nối từ tiếng Anh với nghĩa đúng</h2>
              <p className="text-xs text-[#6E655B] dark:text-[#A69B8E]">
                Chọn 1 từ bên trái rồi chọn nghĩa tương ứng bên phải ({matchedIds.length}/{matchWords.length})
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSessionActive(false)}
              className="text-xs text-[#7B7064] hover:text-[#2B2520] dark:hover:text-[#F6F1E7] cursor-pointer"
            >
              Thoát bài
            </button>
          </div>

          {matchFlashError && (
            <p className="text-xs text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 rounded-xl px-3.5 py-2">
              {matchFlashError}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2.5">
              {matchWords.map((w) => {
                const isDone = matchedIds.includes(w.id);
                const isPicked = pickedWordId === w.id;
                return (
                  <div key={w.id} className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isDone}
                      onClick={() => setPickedWordId(w.id)}
                      className={`flex-1 text-left px-4 py-3 rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
                        isDone
                          ? 'bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-400 opacity-60'
                          : isPicked
                            ? 'bg-[#F6D878] border-[#D6B146] text-[#2B2520]'
                            : 'bg-[#FAF5E8] dark:bg-[#191511] border-[#E8DFCE] dark:border-[#342C24] hover:border-[#D6B146]'
                      }`}
                    >
                      {w.word}
                    </button>
                    <button
                      type="button"
                      onClick={() => playPronunciation(w.word, profile.preferredAccent)}
                      aria-label={`Nghe ${w.word}`}
                      className="w-11 h-11 rounded-xl border border-[#E8DFCE] dark:border-[#342C24] bg-[#FAF5E8] dark:bg-[#191511] flex items-center justify-center hover:bg-[#F6D878] hover:text-[#2B2520] shrink-0 cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="space-y-2.5">
              {matchMeanings.map((w) => {
                const isDone = matchedIds.includes(w.id);
                return (
                  <button
                    key={w.id}
                    type="button"
                    disabled={isDone || !pickedWordId}
                    onClick={() => handleMeaningPick(w)}
                    className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition-colors cursor-pointer ${
                      isDone
                        ? 'bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-400 opacity-60'
                        : pickedWordId
                          ? 'bg-white dark:bg-[#241F1A] border-[#D6B146]/60 hover:bg-[#FAF5E8] dark:hover:bg-[#2C251E]'
                          : 'bg-white dark:bg-[#241F1A] border-[#E8DFCE] dark:border-[#342C24]'
                    }`}
                  >
                    {w.meaningVi}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Standard Question Modes: MCQ / Fill / Listening / Typing */}
      {sessionActive && !finished && mode !== 'match' && currentQuestion && (
        <div className="rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between gap-4">
            <span className="font-mono-tabular text-xs text-[#6E655B] dark:text-[#A69B8E]">
              Câu {currentIdx + 1} / {questions.length} · {currentQuestion.target.topic} ·{' '}
              {currentQuestion.target.cefr}
            </span>
            <button
              type="button"
              onClick={() => setSessionActive(false)}
              className="text-xs text-[#7B7064] hover:text-[#2B2520] dark:hover:text-[#F6F1E7] cursor-pointer"
            >
              Thoát bài
            </button>
          </div>

          <div className="h-1.5 w-full rounded-full bg-[#EFE7D6] dark:bg-[#342C24] overflow-hidden">
            <div
              className="h-full bg-[#F6D878] transition-all duration-300"
              style={{ width: `${Math.round(((currentIdx + 1) / questions.length) * 100)}%` }}
            />
          </div>

          {/* Prompt Area */}
          {mode === 'mcq' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-[#7B7064] dark:text-[#A69B8E]">
                    Chọn nghĩa tiếng Việt đúng của từ sau:
                  </p>
                  <h2 className="font-display text-3xl font-bold mt-1">
                    {currentQuestion.target.word}
                  </h2>
                  <p className="font-mono-tabular text-xs text-[#7B7064] dark:text-[#A69B8E] mt-0.5">
                    {currentQuestion.target.ipa} · {currentQuestion.target.partOfSpeech}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => playPronunciation(currentQuestion.target.word, profile.preferredAccent)}
                  className="w-11 h-11 rounded-xl bg-[#FAF5E8] dark:bg-[#2A231C] flex items-center justify-center hover:bg-[#F6D878] hover:text-[#2B2520] cursor-pointer"
                  aria-label="Nghe phát âm"
                >
                  <Volume2 className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {currentQuestion.options.map((opt) => {
                  const isPicked = selectedChoice === opt.id;
                  const isCorrectOpt = opt.id === currentQuestion.target.id;
                  let style =
                    'bg-[#FAF5E8] dark:bg-[#191511] border-[#E8DFCE] dark:border-[#342C24] hover:border-[#D6B146]';
                  if (selectedChoice !== null) {
                    if (isCorrectOpt) {
                      style =
                        'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-500 text-emerald-800 dark:text-emerald-300';
                    } else if (isPicked) {
                      style =
                        'bg-rose-50 dark:bg-rose-950/30 border-rose-500 text-rose-800 dark:text-rose-300';
                    }
                  }
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={selectedChoice !== null}
                      onClick={() => submitChoice(opt.id, opt.meaningVi)}
                      className={`p-4 rounded-xl border text-left text-sm font-medium transition-colors cursor-pointer ${style}`}
                    >
                      {opt.meaningVi}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {mode === 'listening' && (
            <div className="space-y-5">
              <div className="rounded-2xl bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24] p-6 text-center space-y-3">
                <p className="text-xs text-[#6E655B] dark:text-[#A69B8E]">
                  Nghe phát âm và chọn từ tiếng Anh chính xác
                </p>
                <button
                  type="button"
                  onClick={() =>
                    playPronunciation(currentQuestion.target.word, profile.preferredAccent)
                  }
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#F6D878] text-[#2B2520] font-semibold text-sm hover:brightness-95 cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>Phát âm lại</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentQuestion.options.map((opt) => {
                  const isPicked = selectedChoice === opt.id;
                  const isCorrectOpt = opt.id === currentQuestion.target.id;
                  let style =
                    'bg-[#FAF5E8] dark:bg-[#191511] border-[#E8DFCE] dark:border-[#342C24] hover:border-[#D6B146]';
                  if (selectedChoice !== null) {
                    if (isCorrectOpt) {
                      style =
                        'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-500 text-emerald-800 dark:text-emerald-300';
                    } else if (isPicked) {
                      style =
                        'bg-rose-50 dark:bg-rose-950/30 border-rose-500 text-rose-800 dark:text-rose-300';
                    }
                  }
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={selectedChoice !== null}
                      onClick={() => submitChoice(opt.id, opt.word)}
                      className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${style}`}
                    >
                      <span className="block font-display font-bold text-base">{opt.word}</span>
                      <span className="block font-mono-tabular text-xs text-[#6E655B] dark:text-[#A69B8E]">
                        {opt.ipa}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {(mode === 'fill' || mode === 'typing') && (
            <form onSubmit={submitTypedAnswer} className="space-y-4">
              {mode === 'fill' ? (
                <div>
                  <p className="text-xs text-[#7B7064] dark:text-[#A69B8E] mb-2">
                    Điền từ tiếng Anh thích hợp vào chỗ trống:
                  </p>
                  <div className="rounded-xl bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24] p-4 space-y-2">
                    <p className="text-base font-medium leading-relaxed">
                      {currentQuestion.maskedSentence}
                    </p>
                    <p className="text-xs text-[#6E655B] dark:text-[#A69B8E]">
                      Nghĩa gợi ý: {currentQuestion.target.exampleVi || currentQuestion.target.meaningVi}
                    </p>
                  </div>
                </div>
              ) : (
                <div>
                  <p className="text-xs text-[#7B7064] dark:text-[#A69B8E] mb-1">
                    Viết từ tiếng Anh tương ứng với nghĩa sau:
                  </p>
                  <h2 className="font-display text-2xl font-bold">
                    {currentQuestion.target.meaningVi}
                  </h2>
                  <p className="text-xs text-[#6E655B] dark:text-[#A69B8E] mt-1">
                    Loại từ: {currentQuestion.target.partOfSpeech} · Trình độ {currentQuestion.target.cefr}
                  </p>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={textInput}
                  disabled={selectedChoice !== null}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder="Nhập từ tiếng Anh..."
                  autoFocus
                  className="flex-1 h-11 px-4 rounded-xl bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24] text-sm font-medium focus:outline-none focus:border-[#D6B146]"
                />
                {selectedChoice === null && (
                  <>
                    <button
                      type="button"
                      onClick={() => setShowHint(true)}
                      className="h-11 px-4 rounded-xl border border-[#E8DFCE] dark:border-[#342C24] text-xs font-medium hover:bg-[#FAF5E8] dark:hover:bg-[#2A231C] cursor-pointer"
                    >
                      Gợi ý chữ cái
                    </button>
                    <button
                      type="submit"
                      className="h-11 px-5 rounded-xl bg-[#F6D878] text-[#2B2520] text-sm font-semibold hover:brightness-95 cursor-pointer"
                    >
                      Kiểm tra
                    </button>
                  </>
                )}
              </div>

              {showHint && selectedChoice === null && (
                <p className="font-mono-tabular text-xs text-[#7B7064] dark:text-[#A69B8E]">
                  Gợi ý: bắt đầu bằng “{currentQuestion.target.word.slice(0, 2)}...” ({currentQuestion.target.word.length} ký tự)
                </p>
              )}
            </form>
          )}

          {/* Grading & Explanation Box */}
          {selectedChoice !== null && (
            <div className="pt-4 border-t border-[#EFE7D6] dark:border-[#342C24] space-y-4">
              {answers[answers.length - 1]?.isCorrect ? (
                <div className="flex items-start gap-2.5 text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold">Chính xác!</p>
                    <p className="text-xs text-[#5C5349] dark:text-[#BFB5A7] mt-1">
                      <strong>{currentQuestion.target.word}</strong> ({currentQuestion.target.ipa}):{' '}
                      {currentQuestion.target.meaningVi} — “{currentQuestion.target.exampleEn}”
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-2.5 text-rose-700 dark:text-rose-400">
                  <XCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold">
                      Chưa đúng · Đáp án đúng là: {currentQuestion.target.word} ({currentQuestion.target.meaningVi})
                    </p>
                    <p className="text-xs text-[#5C5349] dark:text-[#BFB5A7] mt-1">
                      Định nghĩa: {currentQuestion.target.definitionEn}
                    </p>
                    {currentQuestion.target.exampleEn && (
                      <p className="text-xs text-[#6E655B] dark:text-[#A69B8E] mt-1">
                        Ví dụ: “{currentQuestion.target.exampleEn}”
                      </p>
                    )}
                  </div>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={goToNextQuestion}
                  className="px-5 py-2.5 rounded-xl bg-[#F6D878] text-[#2B2520] text-sm font-semibold hover:brightness-95 cursor-pointer"
                >
                  {currentIdx + 1 >= questions.length ? 'Xem kết quả' : 'Câu tiếp theo →'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Finished Summary */}
      {sessionActive && finished && (
        <div className="rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-6 sm:p-8 space-y-6">
          <div className="text-center pb-5 border-b border-[#EFE7D6] dark:border-[#342C24]">
            <p className="text-xs font-medium text-[#7B7064] dark:text-[#A69B8E]">Kết quả bài luyện tập</p>
            <h2 className="font-display text-3xl font-bold mt-1 font-mono-tabular">
              {answers.filter((a) => a.isCorrect).length} / {answers.length} điểm (
              {Math.round((answers.filter((a) => a.isCorrect).length / Math.max(1, answers.length)) * 100)}%)
            </h2>
            <p className="text-xs text-[#6E655B] dark:text-[#A69B8E] mt-1.5">
              Tiến độ từng từ đã được cập nhật vào hệ thống Spaced Repetition.
            </p>
          </div>

          <div className="divide-y divide-[#EFE7D6] dark:divide-[#342C24]">
            {answers.map((ans, idx) => (
              <div key={`${ans.word.id}-${idx}`} className="py-3 flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold">
                    {ans.word.word}{' '}
                    <span className="font-normal text-xs text-[#6E655B] dark:text-[#A69B8E]">
                      — {ans.word.meaningVi}
                    </span>
                  </p>
                  <p className="text-xs text-[#6E655B] dark:text-[#A69B8E] mt-0.5">
                    Câu trả lời của bạn: {ans.userAnswer}
                  </p>
                </div>
                <span
                  className={`text-xs font-semibold shrink-0 ${
                    ans.isCorrect
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-rose-700 dark:text-rose-400'
                  }`}
                >
                  {ans.isCorrect ? 'Đúng' : 'Sai'}
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => startSession(mode)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F6D878] text-[#2B2520] text-sm font-semibold cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Làm lượt mới</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSessionActive(false);
                setFinished(false);
              }}
              className="px-5 py-2.5 rounded-xl border border-[#E8DFCE] dark:border-[#342C24] text-sm font-medium cursor-pointer"
            >
              Chọn chế độ khác
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
