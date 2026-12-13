import React, { useMemo, useState } from 'react';
import { Bookmark, Search, Volume2 } from 'lucide-react';
import { CEFR_LEVELS, VOCAB_TOPICS } from '../data/sampleVocab';
import { CefrLevel, VocabWord } from '../types/vocab';
import { useVocaby } from '../context/VocabyContext';
import { playPronunciation } from '../utils/audio';

interface VocabularyLibraryProps {
  globalSearch: string;
  onGlobalSearchChange: (q: string) => void;
  onSelectWord: (word: VocabWord) => void;
}

export const VocabularyLibrary: React.FC<VocabularyLibraryProps> = ({
  globalSearch,
  onGlobalSearchChange,
  onSelectWord,
}) => {
  const { allWords, progressMap, profile, toggleFavorite } = useVocaby();
  const [selectedTopic, setSelectedTopic] = useState<string>('All');
  const [selectedCefr, setSelectedCefr] = useState<CefrLevel | 'All'>('All');
  const [statusFilter, setStatusFilter] = useState<'all' | 'new' | 'learning' | 'mastered' | 'favorites'>('all');

  const filteredWords = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return allWords.filter((w) => {
      if (selectedTopic !== 'All' && w.topic !== selectedTopic) return false;
      if (selectedCefr !== 'All' && w.cefr !== selectedCefr) return false;

      const prog = progressMap[w.id];
      const status = prog?.status ?? 'new';
      if (statusFilter === 'favorites' && !(prog?.isFavorite ?? w.isFavorite)) return false;
      if (statusFilter === 'new' && status !== 'new') return false;
      if (statusFilter === 'learning' && status !== 'learning') return false;
      if (statusFilter === 'mastered' && status !== 'mastered') return false;

      if (!q) return true;
      return (
        w.word.toLowerCase().includes(q) ||
        w.meaningVi.toLowerCase().includes(q) ||
        w.definitionEn.toLowerCase().includes(q) ||
        w.ipa.toLowerCase().includes(q) ||
        w.topic.toLowerCase().includes(q)
      );
    });
  }, [allWords, progressMap, selectedTopic, selectedCefr, statusFilter, globalSearch]);

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E8DFCE] dark:border-[#342C24]">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            Kho từ vựng chuẩn CEFR
          </h1>
          <p className="text-sm text-[#6E655B] dark:text-[#A69B8E] mt-1">
            Tra cứu theo chủ đề, trình độ A1–C2, phiên âm IPA, collocations và họ từ.
          </p>
        </div>
        <p className="font-mono-tabular text-xs text-[#6E655B] dark:text-[#A69B8E]">
          Hiển thị {filteredWords.length} / {allWords.length} từ
        </p>
      </div>

      {/* Filters Toolbar */}
      <div className="space-y-4 rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-4 sm:p-5">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#8A7F73] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={globalSearch}
              onChange={(e) => onGlobalSearchChange(e.target.value)}
              placeholder="Lọc theo từ tiếng Anh, nghĩa tiếng Việt hoặc IPA..."
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24] text-sm focus:outline-none focus:border-[#D6B146]"
            />
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24] overflow-x-auto">
            {(
              [
                { id: 'all', label: 'Tất cả' },
                { id: 'new', label: 'Mới' },
                { id: 'learning', label: 'Đang học' },
                { id: 'mastered', label: 'Đã thuộc' },
                { id: 'favorites', label: 'Yêu thích' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-[#F6D878] text-[#2B2520]'
                    : 'text-[#6E655B] dark:text-[#A69B8E] hover:text-[#2B2520] dark:hover:text-[#F6F1E7]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Topic & CEFR Filters */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-2 border-t border-[#EFE7D6] dark:border-[#342C24]">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            <button
              type="button"
              onClick={() => setSelectedTopic('All')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                selectedTopic === 'All'
                  ? 'bg-[#2B2520] text-white dark:bg-[#F6D878] dark:text-[#2B2520]'
                  : 'bg-[#FAF5E8] dark:bg-[#191511] text-[#6E655B] dark:text-[#A69B8E] hover:text-[#2B2520]'
              }`}
            >
              Mọi chủ đề
            </button>
            {VOCAB_TOPICS.map((topic) => (
              <button
                key={topic}
                type="button"
                onClick={() => setSelectedTopic(topic)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  selectedTopic === topic
                    ? 'bg-[#2B2520] text-white dark:bg-[#F6D878] dark:text-[#2B2520]'
                    : 'bg-[#FAF5E8] dark:bg-[#191511] text-[#6E655B] dark:text-[#A69B8E] hover:text-[#2B2520]'
                }`}
              >
                {topic}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24] self-start">
            <button
              type="button"
              onClick={() => setSelectedCefr('All')}
              className={`px-2.5 py-1 rounded-lg text-xs font-mono-tabular font-medium cursor-pointer ${
                selectedCefr === 'All'
                  ? 'bg-[#F6D878] text-[#2B2520]'
                  : 'text-[#6E655B] dark:text-[#A69B8E]'
              }`}
            >
              A1–C2
            </button>
            {CEFR_LEVELS.map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setSelectedCefr(lvl)}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono-tabular font-medium cursor-pointer ${
                  selectedCefr === lvl
                    ? 'bg-[#F6D878] text-[#2B2520]'
                    : 'text-[#6E655B] dark:text-[#A69B8E]'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Vocabulary Grid */}
      {filteredWords.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-12 text-center">
          <p className="text-base font-medium">Không tìm thấy từ vựng phù hợp</p>
          <p className="text-sm text-[#6E655B] dark:text-[#A69B8E] mt-1">
            Hãy thử xóa bộ lọc hoặc tìm bằng từ khóa khác.
          </p>
          <button
            type="button"
            onClick={() => {
              onGlobalSearchChange('');
              setSelectedTopic('All');
              setSelectedCefr('All');
              setStatusFilter('all');
            }}
            className="mt-4 px-4 py-2 rounded-xl bg-[#F6D878] text-[#2B2520] text-xs font-semibold cursor-pointer"
          >
            Đặt lại bộ lọc
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredWords.map((word) => {
            const prog = progressMap[word.id];
            const isFav = prog?.isFavorite ?? Boolean(word.isFavorite);
            const statusText =
              prog?.status === 'mastered'
                ? 'Đã thuộc'
                : prog?.status === 'learning'
                  ? 'Đang học'
                  : 'Từ mới';

            return (
              <article
                key={word.id}
                onClick={() => onSelectWord(word)}
                className="group rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-5 hover:border-[#D6B146] transition-colors cursor-pointer flex flex-col justify-between"
              >
                <div>
                  {/* Unboxed Typographic Metadata */}
                  <div className="flex items-center justify-between gap-2 text-xs text-[#7B7064] dark:text-[#A69B8E] mb-2">
                    <span className="truncate">
                      {word.cefr} · {word.partOfSpeech} · {word.topic}
                    </span>
                    <span className="shrink-0 font-medium text-[#5C5349] dark:text-[#D5CBBF]">
                      {statusText}
                    </span>
                  </div>

                  {/* Headword & Actions */}
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-xl font-bold text-[#2B2520] dark:text-[#F6F1E7] group-hover:text-[#9A7414] dark:group-hover:text-[#F6D878] transition-colors">
                        {word.word}
                      </h2>
                      <p className="font-mono-tabular text-xs text-[#7B7064] dark:text-[#A69B8E] mt-0.5">
                        {word.ipa}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          playPronunciation(word.word, profile.preferredAccent);
                        }}
                        aria-label={`Phát âm ${word.word}`}
                        className="w-9 h-9 rounded-xl bg-[#FAF5E8] dark:bg-[#2A231C] text-[#5C5349] dark:text-[#D5CBBF] hover:bg-[#F6D878] hover:text-[#2B2520] flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavorite(word);
                        }}
                        aria-label={`Yêu thích ${word.word}`}
                        className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                          isFav
                            ? 'bg-[#F6D878] text-[#2B2520]'
                            : 'bg-[#FAF5E8] dark:bg-[#2A231C] text-[#7B7064] dark:text-[#A69B8E] hover:text-[#2B2520]'
                        }`}
                      >
                        <Bookmark className="w-4 h-4" fill={isFav ? 'currentColor' : 'none'} />
                      </button>
                    </div>
                  </div>

                  <p className="mt-3 text-sm font-medium text-[#2B2520] dark:text-[#F6F1E7]">
                    {word.meaningVi}
                  </p>
                  <p className="mt-1 text-xs text-[#6E655B] dark:text-[#A69B8E] line-clamp-2 leading-relaxed">
                    {word.definitionEn}
                  </p>
                </div>

                {word.collocations.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-[#F2E9D5] dark:border-[#342C24] text-xs text-[#6E655B] dark:text-[#A69B8E] truncate">
                    Collocations: {word.collocations.slice(0, 2).join(' · ')}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
