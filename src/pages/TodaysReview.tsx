import React, { useMemo, useState } from 'react';
import { CalendarClock, CheckCircle2, RotateCcw, Volume2 } from 'lucide-react';
import { ReviewRating, VocabWord } from '../types/vocab';
import { useVocaby } from '../context/VocabyContext';
import { playPronunciation } from '../utils/audio';

interface TodaysReviewProps {
  onSelectWord: (word: VocabWord) => void;
}

export const TodaysReview: React.FC<TodaysReviewProps> = ({ onSelectWord }) => {
  const { dueReviewWords, allWords, progressMap, profile, recordWordReview } = useVocaby();
  const [inSession, setInSession] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [lastIntervalMsg, setLastIntervalMsg] = useState<string | null>(null);

  const currentDueWord = dueReviewWords[0] ?? null;

  const scheduleBuckets = useMemo(() => {
    const now = Date.now();
    const upcomingSoon: Array<{ word: VocabWord; days: number }> = [];
    const spacedLong: Array<{ word: VocabWord; days: number }> = [];

    allWords.forEach((w) => {
      const p = progressMap[w.id];
      if (!p || !p.lastReviewedAt) return;
      const dueTs = new Date(p.nextReviewAt).getTime();
      if (dueTs <= now) return;
      const daysLeft = Math.max(1, Math.ceil((dueTs - now) / (24 * 60 * 60 * 1000)));
      if (p.status === 'mastered' && p.intervalDays >= 6) {
        spacedLong.push({ word: w, days: daysLeft });
      } else {
        upcomingSoon.push({ word: w, days: daysLeft });
      }
    });

    return {
      upcomingSoon: upcomingSoon.sort((a, b) => a.days - b.days),
      spacedLong: spacedLong.sort((a, b) => a.days - b.days),
    };
  }, [allWords, progressMap]);

  const handleReviewAnswer = async (rating: ReviewRating) => {
    if (!currentDueWord) return;
    const { intervalLabel } = await recordWordReview(currentDueWord, rating);
    setLastIntervalMsg(`“${currentDueWord.word}” được lên lịch lại sau ${intervalLabel}.`);
    setRevealed(false);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E8DFCE] dark:border-[#342C24]">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            Today&apos;s Review
          </h1>
          <p className="text-sm text-[#6E655B] dark:text-[#A69B8E] mt-1">
            Lịch ôn tập lặp lại ngắt quãng: từ chưa thuộc xuất hiện dày hơn, từ đã thuộc giãn cách dài hơn.
          </p>
        </div>

        {dueReviewWords.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setInSession((s) => !s);
              setRevealed(false);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F6D878] text-[#2B2520] text-sm font-semibold hover:brightness-95 transition-all cursor-pointer self-start sm:self-auto"
          >
            <CalendarClock className="w-4 h-4" />
            <span>{inSession ? 'Xem danh sách lịch ôn' : `Bắt đầu ôn ngay (${dueReviewWords.length} từ)`}</span>
          </button>
        )}
      </div>

      {lastIntervalMsg && (
        <div className="rounded-xl bg-[#FAF5E8] dark:bg-[#241F1A] border border-[#E8DFCE] dark:border-[#342C24] px-4 py-3 text-xs text-[#5C5349] dark:text-[#D5CBBF] flex items-center justify-between">
          <span>{lastIntervalMsg}</span>
          <button
            type="button"
            onClick={() => setLastIntervalMsg(null)}
            className="text-[#8A7F73] hover:text-[#2B2520] cursor-pointer"
          >
            Đóng
          </button>
        </div>
      )}

      {/* Focused Review Mode */}
      {inSession && currentDueWord ? (
        <div className="max-w-2xl mx-auto rounded-3xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-6 sm:p-10 space-y-6">
          <div className="flex items-center justify-between text-xs text-[#7B7064] dark:text-[#A69B8E]">
            <span>
              Còn lại {dueReviewWords.length} từ đến hạn · {currentDueWord.cefr} · {currentDueWord.topic}
            </span>
            <button
              type="button"
              onClick={() => playPronunciation(currentDueWord.word, profile.preferredAccent)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FAF5E8] dark:bg-[#2A231C] text-[#2B2520] dark:text-[#F6F1E7] cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Phát âm</span>
            </button>
          </div>

          <div className="py-6 text-center">
            <h2 className="font-display text-4xl font-bold">{currentDueWord.word}</h2>
            <p className="font-mono-tabular text-sm text-[#7B7064] dark:text-[#A69B8E] mt-1">
              {currentDueWord.ipa}
            </p>
          </div>

          {!revealed ? (
            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => setRevealed(true)}
                className="px-6 py-3 rounded-xl bg-[#F6D878] text-[#2B2520] font-semibold text-sm hover:brightness-95 transition-all cursor-pointer"
              >
                Hiện đáp án & ví dụ
              </button>
            </div>
          ) : (
            <div className="space-y-6 pt-4 border-t border-[#EFE7D6] dark:border-[#342C24]">
              <div>
                <p className="text-lg font-semibold">{currentDueWord.meaningVi}</p>
                <p className="text-sm text-[#6E655B] dark:text-[#A69B8E] mt-1">
                  {currentDueWord.definitionEn}
                </p>
                {currentDueWord.exampleEn && (
                  <p className="mt-3 text-sm italic text-[#4A4239] dark:text-[#D5CBBF]">
                    “{currentDueWord.exampleEn}”
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleReviewAnswer('again')}
                  className="py-3 px-3 rounded-xl border border-[#E8DFCE] dark:border-[#342C24] hover:border-rose-400 text-xs font-semibold text-rose-700 dark:text-rose-400 cursor-pointer"
                >
                  Quên (10 phút)
                </button>
                <button
                  type="button"
                  onClick={() => handleReviewAnswer('hard')}
                  className="py-3 px-3 rounded-xl border border-[#E8DFCE] dark:border-[#342C24] hover:border-amber-500 text-xs font-semibold text-amber-700 dark:text-amber-400 cursor-pointer"
                >
                  Khó (1–2 ngày)
                </button>
                <button
                  type="button"
                  onClick={() => handleReviewAnswer('good')}
                  className="py-3 px-3 rounded-xl bg-[#F6D878] text-[#2B2520] text-xs font-semibold hover:brightness-95 cursor-pointer"
                >
                  Nhớ tốt
                </button>
                <button
                  type="button"
                  onClick={() => handleReviewAnswer('easy')}
                  className="py-3 px-3 rounded-xl border border-[#E8DFCE] dark:border-[#342C24] hover:border-emerald-500 text-xs font-semibold text-emerald-700 dark:text-emerald-400 cursor-pointer"
                >
                  Rất dễ
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Column 1: Due Now */}
          <section className="rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#EFE7D6] dark:border-[#342C24]">
              <div>
                <h2 className="font-display font-semibold text-base">Cần ôn hôm nay</h2>
                <p className="text-xs text-[#6E655B] dark:text-[#A69B8E]">Ưu tiên cao nhất</p>
              </div>
              <span className="font-mono-tabular text-sm font-bold text-[#9A7414] dark:text-[#F6D878]">
                {dueReviewWords.length}
              </span>
            </div>

            {dueReviewWords.length === 0 ? (
              <div className="py-8 text-center">
                <CheckCircle2 className="w-8 h-8 text-emerald-600 dark:text-emerald-400 mx-auto mb-2" />
                <p className="text-sm font-medium">Đã hoàn thành toàn bộ!</p>
                <p className="text-xs text-[#6E655B] dark:text-[#A69B8E] mt-1">
                  Quay lại vào ngày mai hoặc học thêm từ mới.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {dueReviewWords.map((w) => {
                  const p = progressMap[w.id];
                  return (
                    <div
                      key={w.id}
                      onClick={() => onSelectWord(w)}
                      className="p-3 rounded-xl bg-[#FAF5E8] dark:bg-[#191511] hover:bg-[#F3EAD3] dark:hover:bg-[#2A231C] transition-colors cursor-pointer flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-sm truncate">{w.word}</p>
                        <p className="text-xs text-[#6E655B] dark:text-[#A69B8E] truncate">
                          {w.meaningVi}
                        </p>
                      </div>
                      <span className="font-mono-tabular text-xs text-[#7B7064] dark:text-[#A69B8E] shrink-0">
                        {p?.lapses ? `${p.lapses} lỗi` : 'Đến hạn'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Column 2: Upcoming Short Interval */}
          <section className="rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#EFE7D6] dark:border-[#342C24]">
              <div>
                <h2 className="font-display font-semibold text-base">Đang củng cố</h2>
                <p className="text-xs text-[#6E655B] dark:text-[#A69B8E]">Lặp lại trong vài ngày tới</p>
              </div>
              <span className="font-mono-tabular text-sm font-bold">
                {scheduleBuckets.upcomingSoon.length}
              </span>
            </div>

            {scheduleBuckets.upcomingSoon.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#6E655B] dark:text-[#A69B8E]">
                Chưa có từ nào trong chu kỳ ngắn hạn.
              </p>
            ) : (
              <div className="space-y-2.5">
                {scheduleBuckets.upcomingSoon.map(({ word, days }) => (
                  <div
                    key={word.id}
                    onClick={() => onSelectWord(word)}
                    className="p-3 rounded-xl bg-[#FAF5E8] dark:bg-[#191511] hover:bg-[#F3EAD3] dark:hover:bg-[#2A231C] transition-colors cursor-pointer flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-sm truncate">{word.word}</p>
                      <p className="text-xs text-[#6E655B] dark:text-[#A69B8E] truncate">
                        {word.meaningVi}
                      </p>
                    </div>
                    <span className="font-mono-tabular text-xs text-[#7B7064] dark:text-[#A69B8E] shrink-0">
                      Sau {days} ngày
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Column 3: Long-interval Mastered */}
          <section className="rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#EFE7D6] dark:border-[#342C24]">
              <div>
                <h2 className="font-display font-semibold text-base">Đã thuộc · Giãn cách dài</h2>
                <p className="text-xs text-[#6E655B] dark:text-[#A69B8E]">Khoảng cách ôn tập mở rộng</p>
              </div>
              <span className="font-mono-tabular text-sm font-bold text-emerald-700 dark:text-emerald-400">
                {scheduleBuckets.spacedLong.length}
              </span>
            </div>

            {scheduleBuckets.spacedLong.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#6E655B] dark:text-[#A69B8E]">
                Tiếp tục đánh giá “Nhớ tốt” hoặc “Quá dễ” để đưa từ vào trí nhớ dài hạn.
              </p>
            ) : (
              <div className="space-y-2.5">
                {scheduleBuckets.spacedLong.map(({ word, days }) => (
                  <div
                    key={word.id}
                    onClick={() => onSelectWord(word)}
                    className="p-3 rounded-xl bg-[#FAF5E8] dark:bg-[#191511] hover:bg-[#F3EAD3] dark:hover:bg-[#2A231C] transition-colors cursor-pointer flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-sm truncate">{word.word}</p>
                      <p className="text-xs text-[#6E655B] dark:text-[#A69B8E] truncate">
                        {word.meaningVi}
                      </p>
                    </div>
                    <span className="font-mono-tabular text-xs text-emerald-700 dark:text-emerald-400 shrink-0">
                      Sau {days} ngày
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {inSession && !currentDueWord && (
        <div className="rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-10 text-center">
          <CheckCircle2 className="w-10 h-10 text-emerald-600 dark:text-emerald-400 mx-auto mb-3" />
          <h2 className="font-display text-xl font-bold">Hoàn tất toàn bộ lịch ôn hôm nay!</h2>
          <p className="text-sm text-[#6E655B] dark:text-[#A69B8E] mt-1">
            Tất cả từ đến hạn đã được cập nhật lịch ôn mới.
          </p>
          <button
            type="button"
            onClick={() => setInSession(false)}
            className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F6D878] text-[#2B2520] text-xs font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Quay lại tổng quan lịch ôn</span>
          </button>
        </div>
      )}
    </div>
  );
};
