import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { VOCAB_TOPICS } from '../data/sampleVocab';
import { AppTab } from '../types/vocab';
import { useVocaby } from '../context/VocabyContext';

interface StatisticsProps {
  onNavigate: (tab: AppTab) => void;
}

export const Statistics: React.FC<StatisticsProps> = ({ onNavigate }) => {
  const { studyLogs, progressMap, quizHistory, statsSummary, profile } = useVocaby();
  const [range, setRange] = useState<'week' | 'month'>('week');

  const timelineData = useMemo(() => {
    const daysCount = range === 'week' ? 7 : 30;
    const today = new Date();
    const list: Array<{ label: string; learned: number; reviewed: number; accuracy: number }> = [];

    for (let i = daysCount - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const key = `${y}-${m}-${day}`;
      const log = studyLogs[key];
      const acc =
        log && log.totalAnswers > 0
          ? Math.round((log.correctAnswers / log.totalAnswers) * 100)
          : 0;
      list.push({
        label: `${d.getDate()}/${d.getMonth() + 1}`,
        learned: log?.wordsLearned ?? 0,
        reviewed: log?.wordsReviewed ?? 0,
        accuracy: acc,
      });
    }
    return list;
  }, [studyLogs, range]);

  const topicStats = useMemo(() => {
    return VOCAB_TOPICS.map((topic) => {
      const items = Object.values(progressMap).filter((p) => p.topic === topic);
      const correct = items.reduce((sum, p) => sum + p.correctCount, 0);
      const incorrect = items.reduce((sum, p) => sum + p.incorrectCount, 0);
      const total = correct + incorrect;
      const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;
      const mastered = items.filter((p) => p.status === 'mastered').length;
      return {
        topic,
        studied: items.length,
        mastered,
        accuracy,
        attempts: total,
      };
    }).sort((a, b) => b.accuracy - a.accuracy || b.studied - a.studied);
  }, [progressMap]);

  const strongestTopic = topicStats.find((t) => t.attempts > 0);
  const weakestTopic = [...topicStats].reverse().find((t) => t.attempts > 0);

  const totalDaysMinutes = useMemo(() => {
    return Object.values(studyLogs).reduce((sum, l) => sum + (l.minutesStudied ?? 0), 0);
  }, [studyLogs]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E8DFCE] dark:border-[#342C24]">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">Statistics</h1>
          <p className="text-sm text-[#6E655B] dark:text-[#A69B8E] mt-1">
            Phân tích tần suất học theo tuần/tháng, tỷ lệ trả lời đúng và chủ đề mạnh yếu.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#FAF5E8] dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] self-start">
          <button
            type="button"
            onClick={() => setRange('week')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
              range === 'week' ? 'bg-[#F6D878] text-[#2B2520]' : 'text-[#6E655B] dark:text-[#A69B8E]'
            }`}
          >
            Theo tuần (7 ngày)
          </button>
          <button
            type="button"
            onClick={() => setRange('month')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
              range === 'month' ? 'bg-[#F6D878] text-[#2B2520]' : 'text-[#6E655B] dark:text-[#A69B8E]'
            }`}
          >
            Theo tháng (30 ngày)
          </button>
        </div>
      </div>

      {/* Summary KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-5">
          <p className="text-xs text-[#7B7064] dark:text-[#A69B8E]">Tỷ lệ trả lời đúng</p>
          <p className="font-mono-tabular text-3xl font-bold mt-2">
            {statsSummary.overallAccuracy}%
          </p>
          <p className="text-xs text-[#6E655B] dark:text-[#A69B8E] mt-1">
            Tính trên tất cả lượt ôn &amp; quiz
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-5">
          <p className="text-xs text-[#7B7064] dark:text-[#A69B8E]">Tổng thời gian tích lũy</p>
          <p className="font-mono-tabular text-3xl font-bold mt-2">{totalDaysMinutes} phút</p>
          <p className="text-xs text-[#6E655B] dark:text-[#A69B8E] mt-1">
            Chuỗi hiện tại: {profile.streakCount} ngày
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-5">
          <p className="text-xs text-[#7B7064] dark:text-[#A69B8E]">Chủ đề mạnh nhất</p>
          <p className="font-display text-2xl font-bold mt-2">
            {strongestTopic ? strongestTopic.topic : 'Chưa có dữ liệu'}
          </p>
          <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1 font-mono-tabular">
            {strongestTopic ? `${strongestTopic.accuracy}% chính xác` : 'Hãy hoàn thành vài lượt ôn'}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-5">
          <p className="text-xs text-[#7B7064] dark:text-[#A69B8E]">Chủ đề cần cải thiện</p>
          <p className="font-display text-2xl font-bold mt-2">
            {weakestTopic ? weakestTopic.topic : 'Chưa có dữ liệu'}
          </p>
          <p className="text-xs text-amber-700 dark:text-amber-400 mt-1 font-mono-tabular">
            {weakestTopic ? `${weakestTopic.accuracy}% chính xác` : 'Mọi chủ đề đang cân bằng'}
          </p>
        </div>
      </div>

      {/* Main Timeline Chart */}
      <div className="rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-6">
        <div className="mb-5">
          <h2 className="font-display text-lg font-semibold">
            Số từ học &amp; ôn tập ({range === 'week' ? '7 ngày qua' : '30 ngày qua'})
          </h2>
          <p className="text-xs text-[#6E655B] dark:text-[#A69B8E]">
            Theo dõi nhịp độ học đều đặn qua từng ngày
          </p>
        </div>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={timelineData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="vocabyGoldGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#F6D878" stopOpacity={0.65} />
                  <stop offset="95%" stopColor="#F6D878" stopOpacity={0.05} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E8DFCE" opacity={0.5} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: '#7B7064' }}
                axisLine={false}
                tickLine={false}
                interval={range === 'month' ? 4 : 0}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#7B7064' }}
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: '12px',
                  border: '1px solid #E8DFCE',
                  backgroundColor: '#FFFDF8',
                  color: '#2B2520',
                  fontSize: '12px',
                }}
              />
              <Area
                type="monotone"
                dataKey="reviewed"
                name="Lượt ôn tập"
                stroke="#B8922A"
                strokeWidth={2}
                fill="url(#vocabyGoldGrad)"
              />
              <Area
                type="monotone"
                dataKey="learned"
                name="Từ mới"
                stroke="#2B2520"
                strokeWidth={1.8}
                fillOpacity={0}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Topic Breakdown & Quiz History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold">Thống kê chủ đề mạnh &amp; yếu</h2>
              <p className="text-xs text-[#6E655B] dark:text-[#A69B8E]">
                Độ chính xác và số từ đã luyện theo từng nhóm chủ đề
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('practice')}
              className="px-3 py-1.5 rounded-lg bg-[#F6D878] text-[#2B2520] text-xs font-semibold cursor-pointer"
            >
              Luyện thêm
            </button>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topicStats} layout="vertical" margin={{ top: 0, right: 16, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E8DFCE" opacity={0.4} />
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: '#7B7064' }} />
                <YAxis
                  type="category"
                  dataKey="topic"
                  width={90}
                  tick={{ fontSize: 11, fill: '#7B7064' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E8DFCE',
                    backgroundColor: '#FFFDF8',
                    color: '#2B2520',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="accuracy" name="Độ chính xác (%)" fill="#F6D878" radius={[0, 6, 6, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-6 space-y-4">
          <div>
            <h2 className="font-display text-lg font-semibold">Lịch sử bài kiểm tra gần đây</h2>
            <p className="text-xs text-[#6E655B] dark:text-[#A69B8E]">
              Kết quả các phiên Practice đã hoàn thành
            </p>
          </div>

          {quizHistory.length === 0 ? (
            <p className="py-10 text-center text-xs text-[#6E655B] dark:text-[#A69B8E]">
              Chưa có bài kiểm tra nào được ghi nhận.
            </p>
          ) : (
            <div className="divide-y divide-[#EFE7D6] dark:divide-[#342C24]">
              {quizHistory.slice(0, 7).map((q) => (
                <div key={q.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">
                      {q.mode} · {q.topic}
                    </p>
                    <p className="text-xs text-[#6E655B] dark:text-[#A69B8E] font-mono-tabular">
                      {new Date(q.createdAt).toLocaleDateString('vi-VN')}
                    </p>
                  </div>
                  <span className="font-mono-tabular text-sm font-semibold shrink-0">
                    {q.score}/{q.total} ({q.accuracy}%)
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
