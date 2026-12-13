import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Bookmark, CheckCircle2, RotateCcw, Volume2 } from 'lucide-react';
import { VOCAB_TOPICS } from '../data/sampleVocab';
import { ReviewRating } from '../types/vocab';
import { useVocaby } from '../context/VocabyContext';
import { playPronunciation } from '../utils/audio';

export const Flashcards: React.FC = () => {
  const { allWords, progressMap, profile, recordWordReview, toggleFavorite } = useVocaby();
  const [topicFilter, setTopicFilter] = useState<string>('All');
  const [deckMode, setDeckMode] = useState<'all' | 'unmastered' | 'favorites'>('all');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [sessionCompleted, setSessionCompleted] = useState(0);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  const deck = useMemo(() => {
    return allWords.filter((w) => {
      if (topicFilter !== 'All' && w.topic !== topicFilter) return false;
      const prog = progressMap[w.id];
      if (deckMode === 'unmastered' && prog?.status === 'mastered') return false;
      if (deckMode === 'favorites' && !(prog?.isFavorite ?? w.isFavorite)) return false;
      return true;
    });
  }, [allWords, progressMap, topicFilter, deckMode]);

  useEffect(() => {
    setCurrentIndex(0);
    setIsFlipped(false);
    setSessionCompleted(0);
  }, [topicFilter, deckMode]);

  const activeWord = deck[currentIndex] ?? null;
  const activeProgress = activeWord ? progressMap[activeWord.id] : undefined;
  const isFav = activeWord ? activeProgress?.isFavorite ?? Boolean(activeWord.isFavorite) : false;

  const handleRate = useCallback(
    async (rating: ReviewRating) => {
      if (!activeWord) return;
      const { intervalLabel } = await recordWordReview(activeWord, rating);
      setFeedbackBanner(`Đã lưu đánh giá cho "${activeWord.word}" · Lần ôn tiếp theo: ${intervalLabel}`);
      setSessionCompleted((c) => c + 1);
      setIsFlipped(false);
      setTimeout(() => {
        setCurrentIndex((prev) => (prev + 1 < deck.length ? prev + 1 : deck.length));
      }, 140);
    },
    [activeWord, deck.length, recordWordReview]
  );

  // Keyboard shortcuts: Space to flip, A for audio, 1-4 to rate when flipped
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (!activeWord) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setIsFlipped((f) => !f);
      } else if (e.key.toLowerCase() === 'a') {
        playPronunciation(activeWord.word, profile.preferredAccent);
      } else if (isFlipped) {
        if (e.key === '1') handleRate('again');
        if (e.key === '2') handleRate('hard');
        if (e.key === '3') handleRate('good');
        if (e.key === '4') handleRate('easy');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeWord, isFlipped, profile.preferredAccent, handleRate]);

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E8DFCE] dark:border-[#342C24]">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">Flashcards</h1>
          <p className="text-sm text-[#6E655B] dark:text-[#A69B8E] mt-1">
            Nhấn vào thẻ hoặc phím Space để lật mặt sau và đánh giá mức độ ghi nhớ.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={topicFilter}
            onChange={(e) => setTopicFilter(e.target.value)}
            aria-label="Chọn chủ đề Flashcards"
            className="h-10 px-3 rounded-xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] text-xs font-medium focus:outline-none focus:border-[#D6B146]"
          >
            <option value="All">Tất cả chủ đề</option>
            {VOCAB_TOPICS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#FAF5E8] dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24]">
            {(
              [
                { id: 'all', label: 'Tất cả' },
                { id: 'unmastered', label: 'Chưa thuộc' },
                { id: 'favorites', label: 'Yêu thích' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setDeckMode(m.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  deckMode === m.id
                    ? 'bg-[#F6D878] text-[#2B2520]'
                    : 'text-[#6E655B] dark:text-[#A69B8E]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      {deck.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-[#6E655B] dark:text-[#A69B8E]">
            <span className="font-mono-tabular">
              Thẻ {Math.min(currentIndex + 1, deck.length)} / {deck.length}
            </span>
            <span className="font-mono-tabular">Đã ôn trong phiên: {sessionCompleted}</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-[#EFE7D6] dark:bg-[#342C24] overflow-hidden">
            <div
              className="h-full bg-[#F6D878] transition-all duration-300"
              style={{ width: `${Math.min(100, Math.round((currentIndex / deck.length) * 100))}%` }}
            />
          </div>
        </div>
      )}

      {feedbackBanner && (
        <div className="rounded-xl bg-[#FAF5E8] dark:bg-[#241F1A] border border-[#E8DFCE] dark:border-[#342C24] px-4 py-2.5 text-xs text-[#5C5349] dark:text-[#D5CBBF] flex items-center justify-between">
          <span>{feedbackBanner}</span>
          <button
            type="button"
            onClick={() => setFeedbackBanner(null)}
            className="text-[#8A7F73] hover:text-[#2B2520] ml-3 cursor-pointer"
          >
            Ẩn
          </button>
        </div>
      )}

      {/* Empty or Completed State */}
      {deck.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-12 text-center">
          <p className="text-base font-semibold">Không có thẻ nào trong bộ lọc này</p>
          <p className="text-sm text-[#6E655B] dark:text-[#A69B8E] mt-1">
            Hãy chuyển sang tất cả chủ đề hoặc đánh dấu yêu thích một số từ vựng trước.
          </p>
          <button
            type="button"
            onClick={() => {
              setTopicFilter('All');
              setDeckMode('all');
            }}
            className="mt-4 px-5 py-2.5 rounded-xl bg-[#F6D878] text-[#2B2520] text-xs font-semibold cursor-pointer"
          >
            Xem toàn bộ thẻ
          </button>
        </div>
      ) : currentIndex >= deck.length ? (
        <div className="rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-12 text-center">
          <CheckCircle2 className="w-10 h-10 text-emerald-600 dark:text-emerald-400 mx-auto mb-3" />
          <h2 className="font-display text-2xl font-bold">Hoàn thành phiên Flashcards!</h2>
          <p className="text-sm text-[#6E655B] dark:text-[#A69B8E] mt-2">
            Bạn đã ôn tập {sessionCompleted} thẻ trong phiên này. Hệ thống Spaced Repetition đã tự động lên lịch nhắc lại.
          </p>
          <button
            type="button"
            onClick={() => {
              setCurrentIndex(0);
              setSessionCompleted(0);
              setIsFlipped(false);
            }}
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F6D878] text-[#2B2520] text-sm font-semibold cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Học lại bộ thẻ này</span>
          </button>
        </div>
      ) : (
        activeWord && (
          <div className="space-y-6">
            {/* 3D Flip Card */}
            <div className="perspective-1200">
              <div
                onClick={() => setIsFlipped((f) => !f)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') setIsFlipped((f) => !f);
                }}
                aria-label="Lật thẻ từ vựng"
                className={`relative w-full min-h-[360px] sm:min-h-[400px] transition-transform duration-500 transform-style-3d cursor-pointer ${
                  isFlipped ? 'rotate-y-180' : ''
                }`}
              >
                {/* Front Face */}
                <div className="absolute inset-0 backface-hidden rounded-3xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-6 sm:p-10 flex flex-col justify-between shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-[#7B7064] dark:text-[#A69B8E]">
                      {activeWord.cefr} · {activeWord.topic} · {activeWord.partOfSpeech}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          playPronunciation(activeWord.word, profile.preferredAccent);
                        }}
                        aria-label="Nghe phát âm"
                        className="w-10 h-10 rounded-xl bg-[#FAF5E8] dark:bg-[#2A231C] flex items-center justify-center hover:bg-[#F6D878] hover:text-[#2B2520] transition-colors cursor-pointer"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavorite(activeWord);
                        }}
                        aria-label="Lưu yêu thích"
                        className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                          isFav
                            ? 'bg-[#F6D878] text-[#2B2520]'
                            : 'bg-[#FAF5E8] dark:bg-[#2A231C] text-[#7B7064] dark:text-[#A69B8E]'
                        }`}
                      >
                        <Bookmark className="w-4 h-4" fill={isFav ? 'currentColor' : 'none'} />
                      </button>
                    </div>
                  </div>

                  <div className="text-center my-auto py-8">
                    <h2 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#2B2520] dark:text-[#F6F1E7]">
                      {activeWord.word}
                    </h2>
                    <p className="mt-4 text-xs text-[#8A7F73] dark:text-[#9E9284]">
                      Chạm vào thẻ hoặc nhấn Space để xem nghĩa & ví dụ
                    </p>
                  </div>

                  <div className="flex items-center justify-center gap-4 text-xs text-[#8A7F73]">
                    <span>Phím A: Nghe phát âm</span>
                    <span aria-hidden="true">·</span>
                    <span>Space: Lật thẻ</span>
                  </div>
                </div>

                {/* Back Face */}
                <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-3xl bg-[#FAF5E8] dark:bg-[#241F1A] border border-[#E2D3B5] dark:border-[#3D3329] p-6 sm:p-10 flex flex-col justify-between shadow-sm overflow-y-auto">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-baseline gap-3 flex-wrap">
                        <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#2B2520] dark:text-[#F6F1E7]">
                          {activeWord.word}
                        </h3>
                        <span className="font-mono-tabular text-sm text-[#6E655B] dark:text-[#A69B8E]">
                          {activeWord.ipa}
                        </span>
                      </div>
                      <p className="text-xs text-[#7B7064] dark:text-[#A69B8E] mt-1">
                        {activeWord.partOfSpeech} · {activeWord.cefr} · {activeWord.topic}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        playPronunciation(activeWord.word, profile.preferredAccent);
                      }}
                      aria-label="Nghe phát âm"
                      className="w-10 h-10 rounded-xl bg-white dark:bg-[#2F2820] border border-[#E8DFCE] dark:border-[#3D3329] flex items-center justify-center hover:bg-[#F6D878] hover:text-[#2B2520] transition-colors shrink-0 cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="my-auto py-4 space-y-4">
                    <div>
                      <p className="text-xl font-semibold text-[#2B2520] dark:text-[#F6F1E7]">
                        {activeWord.meaningVi}
                      </p>
                      {activeWord.definitionEn && (
                        <p className="text-sm text-[#5C5349] dark:text-[#BFB5A7] mt-1 leading-relaxed">
                          {activeWord.definitionEn}
                        </p>
                      )}
                    </div>

                    {activeWord.exampleEn && (
                      <div className="rounded-xl bg-white dark:bg-[#1A1612] border border-[#E8DFCE] dark:border-[#342C24] p-4">
                        <p className="text-sm font-medium text-[#2B2520] dark:text-[#F6F1E7]">
                          “{activeWord.exampleEn}”
                        </p>
                        {activeWord.exampleVi && (
                          <p className="text-xs text-[#6E655B] dark:text-[#A69B8E] mt-1">
                            {activeWord.exampleVi}
                          </p>
                        )}
                      </div>
                    )}

                    {activeWord.collocations.length > 0 && (
                      <p className="text-xs text-[#6E655B] dark:text-[#A69B8E]">
                        <strong>Collocations:</strong> {activeWord.collocations.join(' · ')}
                      </p>
                    )}
                  </div>

                  <p className="text-center text-xs text-[#7B7064] dark:text-[#A69B8E]">
                    Chọn mức độ ghi nhớ bên dưới để lên lịch ôn tập tiếp theo
                  </p>
                </div>
              </div>
            </div>

            {/* Rating Buttons */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <button
                type="button"
                onClick={() => handleRate('again')}
                className="rounded-2xl border border-[#E8DFCE] dark:border-[#342C24] bg-white dark:bg-[#211C17] hover:border-rose-400 px-4 py-3.5 text-left transition-colors cursor-pointer"
              >
                <span className="block text-sm font-semibold text-rose-700 dark:text-rose-400">
                  Chưa nhớ
                </span>
                <span className="block text-xs text-[#6E655B] dark:text-[#A69B8E] mt-0.5">
                  Ôn lại sau 10 phút · [1]
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleRate('hard')}
                className="rounded-2xl border border-[#E8DFCE] dark:border-[#342C24] bg-white dark:bg-[#211C17] hover:border-amber-500 px-4 py-3.5 text-left transition-colors cursor-pointer"
              >
                <span className="block text-sm font-semibold text-amber-700 dark:text-amber-400">
                  Hơi khó
                </span>
                <span className="block text-xs text-[#6E655B] dark:text-[#A69B8E] mt-0.5">
                  Khoảng 1–2 ngày · [2]
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleRate('good')}
                className="rounded-2xl border border-[#E6C55E] bg-[#F6D878] text-[#2B2520] hover:brightness-95 px-4 py-3.5 text-left transition-all cursor-pointer"
              >
                <span className="block text-sm font-semibold">Nhớ tốt</span>
                <span className="block text-xs opacity-80 mt-0.5">Giãn cách chuẩn · [3]</span>
              </button>

              <button
                type="button"
                onClick={() => handleRate('easy')}
                className="rounded-2xl border border-[#E8DFCE] dark:border-[#342C24] bg-white dark:bg-[#211C17] hover:border-emerald-500 px-4 py-3.5 text-left transition-colors cursor-pointer"
              >
                <span className="block text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                  Quá dễ
                </span>
                <span className="block text-xs text-[#6E655B] dark:text-[#A69B8E] mt-0.5">
                  Giãn cách dài · [4]
                </span>
              </button>
            </div>
          </div>
        )
      )}
    </div>
  );
};
