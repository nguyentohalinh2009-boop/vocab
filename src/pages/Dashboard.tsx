import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, BookOpen, CalendarClock, Flame, Layers, Target, Volume2 } from 'lucide-react';
import { AppTab, VocabWord } from '../types/vocab';
import { useVocaby } from '../context/VocabyContext';
import { playPronunciation } from '../utils/audio';

interface DashboardProps {
  onNavigate: (tab: AppTab) => void;
  onSelectWord: (word: VocabWord) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate, onSelectWord }) => {
  const {
    profile,
    statsSummary,
    todayLog,
    studyLogs,
    dueReviewWords,
    allWords,
    progressMap,
  } = useVocaby();

  const goalProgressPct = Math.min(
    100,
    Math.round((todayLog.wordsLearned / Math.max(1, profile.dailyGoal)) * 100)
  );

  const chartData = useMemo(() => {
    const days: Array<{ label: string; learned: number; reviewed: number }> = [];
    const today = new Date();
    const weekdayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const key = `${y}-${m}-${day}`;
      const log = studyLogs[key];
      days.push({
        label: i === 0 ? 'Hôm nay' : `${weekdayNames[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`,
        learned: log?.wordsLearned ?? 0,
        reviewed: log?.wordsReviewed ?? 0,
      });
    }
    return days;
  }, [studyLogs]);

  const unlearnedPreview = useMemo(() => {
    return allWords.filter((w) => !progressMap[w.id] || progressMap[w.id].status === 'new').slice(0, 4);
  }, [allWords, progressMap]);

  return (
    <div className="space-y-8">
      {/* Hero / Welcome Focal Anchor */}
      <section className="rounded-2xl border border-[#E8DFCE] dark:border-[#342C24] bg-[#FAF5E8] dark:bg-[#211C17] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div>
            <p className="text-xs font-medium text-[#7B7064] dark:text-[#A69B8E] mb-2">
              Không gian học từ vựng hằng ngày
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#2B2520] dark:text-[#F6F1E7]">
              Chào {profile.displayName}, hôm nay bạn muốn chinh phục nhóm từ nào?
            </h1>
            <p className="mt-2.5 text-sm text-[#5C5349] dark:text-[#BFB5A7] max-w-xl leading-relaxed">
              {dueReviewWords.length > 0
                ? `Bạn có ${dueReviewWords.length} từ đến hạn ôn tập theo lịch lặp lại ngắt quãng và ${Math.max(0, profile.dailyGoal - todayLog.wordsLearned)} từ mới để hoàn thành mục tiêu hôm nay.`
                : 'Bạn đã hoàn thành toàn bộ từ đến hạn hôm nay. Hãy khám phá thêm từ mới hoặc luyện tập trắc nghiệm để giữ nhịp streak.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate(dueReviewWords.length > 0 ? 'review' : 'flashcards')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F6D878] text-[#2B2520] font-semibold text-sm hover:brightness-95 transition-all cursor-pointer whitespace-nowrap"
            >
              <span>{dueReviewWords.length > 0 ? "Ôn tập Today's Review" : 'Học Flashcards ngay'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('practice')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#DED2BC] dark:border-[#3E342A] bg-white dark:bg-[#191511] text-sm font-medium hover:bg-[#F3EAD3] dark:hover:bg-[#2A231C] transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Làm bài Practice</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[190px] lg:min-h-full bg-[#F8E9C8] dark:bg-[#2B231B]">
          <img
            src="/src/assets/images/hero_korean_study_1797154185036.jpg"
            alt="Góc học từ vựng tối giản TOLINE.VOCAB"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#2B2520]/65 via-[#2B2520]/15 to-transparent flex items-end p-5">
            <div className="text-white">
              <p className="text-xs opacity-90">Mục tiêu hôm nay</p>
              <p className="font-mono-tabular text-lg font-semibold">
                {todayLog.wordsLearned} / {profile.dailyGoal} từ mới ({goalProgressPct}%)
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Stat Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-5">
          <div className="flex items-center justify-between text-[#7B7064] dark:text-[#A69B8E] mb-3">
            <span className="text-xs font-medium">Tổng số từ đã học</span>
            <BookOpen className="w-4 h-4" />
          </div>
          <p className="font-mono-tabular text-3xl font-bold text-[#2B2520] dark:text-[#F6F1E7]">
            {statsSummary.learnedCount}
          </p>
          <p className="mt-1.5 text-xs text-[#6E655B] dark:text-[#A69B8E]">
            Trên tổng số {allWords.length} từ trong thư viện
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-5">
          <div className="flex items-center justify-between text-[#7B7064] dark:text-[#A69B8E] mb-3">
            <span className="text-xs font-medium">Số từ đã thuộc</span>
            <Layers className="w-4 h-4" />
          </div>
          <p className="font-mono-tabular text-3xl font-bold text-[#2B2520] dark:text-[#F6F1E7]">
            {statsSummary.masteredCount}
          </p>
          <p className="mt-1.5 text-xs text-[#6E655B] dark:text-[#A69B8E]">
            Độ chính xác trung bình {statsSummary.overallAccuracy}%
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-5">
          <div className="flex items-center justify-between text-[#7B7064] dark:text-[#A69B8E] mb-3">
            <span className="text-xs font-medium">Số từ cần ôn hôm nay</span>
            <CalendarClock className="w-4 h-4" />
          </div>
          <p className="font-mono-tabular text-3xl font-bold text-[#2B2520] dark:text-[#F6F1E7]">
            {statsSummary.dueCount}
          </p>
          <p className="mt-1.5 text-xs text-[#6E655B] dark:text-[#A69B8E]">
            Ưu tiên từ mới sai hoặc sắp quên
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-5">
          <div className="flex items-center justify-between text-[#7B7064] dark:text-[#A69B8E] mb-3">
            <span className="text-xs font-medium">Streak học tập</span>
            <Flame className="w-4 h-4 text-[#C9961A]" />
          </div>
          <p className="font-mono-tabular text-3xl font-bold text-[#2B2520] dark:text-[#F6F1E7]">
            {profile.streakCount} <span className="text-base font-normal">ngày</span>
          </p>
          <p className="mt-1.5 text-xs text-[#6E655B] dark:text-[#A69B8E]">
            Kỷ lục cá nhân: {profile.bestStreak} ngày · {profile.totalXP} XP
          </p>
        </div>
      </section>

      {/* Chart + Daily Goal Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 7-day Learning Progress Chart */}
        <div className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="font-display text-lg font-semibold">Biểu đồ tiến độ 7 ngày qua</h2>
              <p className="text-xs text-[#6E655B] dark:text-[#A69B8E]">
                Số từ mới đã học và lượt ôn tập mỗi ngày
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-[#6E655B] dark:text-[#A69B8E]">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#F6D878]" /> Từ mới
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#D6C6A5] dark:bg-[#6E604F]" /> Lượt ôn
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E8DFCE" opacity={0.5} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#7B7064' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#7B7064' }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(246, 216, 120, 0.12)' }}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E8DFCE',
                    backgroundColor: '#FFFDF8',
                    color: '#2B2520',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="learned" name="Từ mới" fill="#F6D878" radius={[6, 6, 0, 0]} maxBarSize={28} />
                <Bar dataKey="reviewed" name="Lượt ôn" fill="#D6C6A5" radius={[6, 6, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Daily Goal & Quick Unlearned Suggestions */}
        <div className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-6 flex flex-col justify-between gap-6">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-lg font-semibold">Mục tiêu mỗi ngày</h2>
              <Target className="w-4 h-4 text-[#8A7F73]" />
            </div>

            <div className="flex items-baseline justify-between mb-2">
              <span className="font-mono-tabular text-3xl font-bold">
                {todayLog.wordsLearned}
                <span className="text-base font-normal text-[#7B7064] dark:text-[#A69B8E]">
                  {' '}
                  / {profile.dailyGoal} từ
                </span>
              </span>
              <span className="font-mono-tabular text-sm font-semibold text-[#9A7414] dark:text-[#F6D878]">
                {goalProgressPct}%
              </span>
            </div>

            <div className="h-2.5 w-full rounded-full bg-[#F3EAD3] dark:bg-[#342C24] overflow-hidden">
              <div
                className="h-full bg-[#F6D878] transition-all duration-300"
                style={{ width: `${goalProgressPct}%` }}
              />
            </div>

            <p className="mt-3 text-xs text-[#6E655B] dark:text-[#A69B8E] leading-relaxed">
              {goalProgressPct >= 100
                ? 'Hoàn thành xuất sắc mục tiêu hôm nay! Bạn vẫn có thể học thêm hoặc điều chỉnh mục tiêu trong Cài đặt.'
                : `Học thêm ${profile.dailyGoal - todayLog.wordsLearned} từ nữa để hoàn thành mục tiêu ngày hôm nay.`}
            </p>
          </div>

          <div className="pt-4 border-t border-[#EFE7D6] dark:border-[#342C24]">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-[#6E655B] dark:text-[#A69B8E]">
                Gợi ý từ mới cho hôm nay
              </span>
              <button
                type="button"
                onClick={() => onNavigate('vocabulary')}
                className="text-xs font-medium text-[#9A7414] dark:text-[#F6D878] hover:underline cursor-pointer"
              >
                Xem tất cả
              </button>
            </div>
            <div className="space-y-2">
              {unlearnedPreview.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => onSelectWord(w)}
                  className="w-full flex items-center justify-between py-2 px-3 rounded-xl bg-[#FAF5E8] dark:bg-[#191511] hover:bg-[#F3EAD3] dark:hover:bg-[#2A231C] transition-colors text-left cursor-pointer"
                >
                  <span className="min-w-0">
                    <span className="block text-sm font-medium truncate">{w.word}</span>
                    <span className="block text-xs text-[#6E655B] dark:text-[#A69B8E] truncate">
                      {w.meaningVi}
                    </span>
                  </span>
                  <span className="font-mono-tabular text-xs text-[#7B7064] dark:text-[#A69B8E] ml-2 shrink-0">
                    {w.cefr}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Today's Review Due Words List */}
      <section className="rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EFE7D6] dark:border-[#342C24]">
          <div>
            <h2 className="font-display text-lg font-semibold">Danh sách từ cần ôn hôm nay</h2>
            <p className="text-xs text-[#6E655B] dark:text-[#A69B8E]">
              Được sắp xếp theo mức độ ưu tiên ghi nhớ của thuật toán Spaced Repetition
            </p>
          </div>
          {dueReviewWords.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('review')}
              className="px-4 py-2 rounded-xl bg-[#F6D878] text-[#2B2520] text-xs font-semibold hover:brightness-95 transition-all cursor-pointer self-start sm:self-auto whitespace-nowrap"
            >
              Bắt đầu phiên ôn ({dueReviewWords.length} từ)
            </button>
          )}
        </div>

        {dueReviewWords.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm font-medium">Không còn từ nào đến hạn ôn tập hôm nay</p>
            <p className="text-xs text-[#6E655B] dark:text-[#A69B8E] mt-1">
              Mở Flashcards hoặc Kho từ vựng để học thêm từ mới.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#EFE7D6] dark:divide-[#342C24]">
            {dueReviewWords.slice(0, 8).map((word) => {
              const prog = progressMap[word.id];
              return (
                <div
                  key={word.id}
                  onClick={() => onSelectWord(word)}
                  className="py-3.5 flex items-center justify-between gap-4 hover:bg-[#FAF5E8]/60 dark:hover:bg-[#29231C]/50 px-2 -mx-2 rounded-xl transition-colors cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2.5 flex-wrap">
                      <span className="font-display font-semibold text-base">{word.word}</span>
                      <span className="font-mono-tabular text-xs text-[#7B7064] dark:text-[#A69B8E]">
                        {word.ipa}
                      </span>
                      <span className="text-xs text-[#7B7064] dark:text-[#A69B8E]">
                        · {word.cefr} · {word.topic}
                      </span>
                    </div>
                    <p className="text-xs text-[#5C5349] dark:text-[#BFB5A7] mt-0.5 truncate">
                      {word.meaningVi}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="hidden sm:inline font-mono-tabular text-xs text-[#7B7064] dark:text-[#A69B8E]">
                      {prog && prog.lapses > 0 ? `Ưu tiên cao · ${prog.lapses} lần quên` : 'Đến hạn ôn'}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        playPronunciation(word.word, profile.preferredAccent);
                      }}
                      aria-label={`Nghe ${word.word}`}
                      className="w-9 h-9 rounded-xl bg-[#FAF5E8] dark:bg-[#2A231C] flex items-center justify-center hover:bg-[#F6D878] hover:text-[#2B2520] transition-colors cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
