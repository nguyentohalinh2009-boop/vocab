import React, { useState } from 'react';
import { Bookmark, Check, Sparkles, Volume2, X } from 'lucide-react';
import { VocabWord } from '../types/vocab';
import { useVocaby } from '../context/VocabyContext';
import { playPronunciation } from '../utils/audio';

interface WordDetailModalProps {
  word: VocabWord | null;
  onClose: () => void;
  onAskAI?: (wordText: string) => void;
}

export const WordDetailModal: React.FC<WordDetailModalProps> = ({ word, onClose, onAskAI }) => {
  const { progressMap, profile, toggleFavorite, updateWordNote, recordWordReview } = useVocaby();
  const [noteDraft, setNoteDraft] = useState(word?.note ?? '');
  const [noteSaved, setNoteSaved] = useState(false);
  const [playingAccent, setPlayingAccent] = useState<string | null>(null);

  React.useEffect(() => {
    if (word) {
      setNoteDraft(progressMap[word.id]?.note ?? word.note ?? '');
      setNoteSaved(false);
    }
  }, [word, progressMap]);

  if (!word) return null;

  const progress = progressMap[word.id];
  const isFav = progress?.isFavorite ?? Boolean(word.isFavorite);
  const statusText =
    progress?.status === 'mastered'
      ? 'Đã thuộc'
      : progress?.status === 'learning'
        ? 'Đang học'
        : 'Từ mới';

  const handleSpeak = async (accent: 'en-US' | 'en-GB') => {
    setPlayingAccent(accent);
    await playPronunciation(word.word, accent);
    setPlayingAccent(null);
  };

  const handleSaveNote = async () => {
    await updateWordNote(word, noteDraft);
    setNoteSaved(true);
    setTimeout(() => setNoteSaved(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#FFFDF8] dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-6 sm:p-8 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Row */}
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#EFE7D6] dark:border-[#342C24]">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-[#6E655B] dark:text-[#A69B8E] mb-2">
              <span>{word.cefr}</span>
              <span aria-hidden="true">·</span>
              <span>{word.topic}</span>
              <span aria-hidden="true">·</span>
              <span>{word.partOfSpeech}</span>
              <span aria-hidden="true">·</span>
              <span>{statusText}</span>
            </div>
            <h2 className="font-display text-3xl font-bold text-[#2B2520] dark:text-[#F6F1E7] tracking-tight">
              {word.word}
            </h2>
            <p className="font-mono-tabular text-sm text-[#6E655B] dark:text-[#A69B8E] mt-1">
              {word.ipa || '/.../'}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => toggleFavorite(word)}
              aria-label={isFav ? 'Bỏ yêu thích' : 'Lưu vào yêu thích'}
              className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
                isFav
                  ? 'bg-[#F6D878] border-[#E6C55E] text-[#2B2520]'
                  : 'border-[#E8DFCE] dark:border-[#342C24] text-[#6E655B] dark:text-[#A69B8E] hover:bg-[#FAF5E8] dark:hover:bg-[#2B241D]'
              }`}
            >
              <Bookmark className="w-4 h-4" fill={isFav ? 'currentColor' : 'none'} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng chi tiết từ vựng"
              className="w-10 h-10 rounded-xl border border-[#E8DFCE] dark:border-[#342C24] text-[#6E655B] dark:text-[#A69B8E] hover:bg-[#FAF5E8] dark:hover:bg-[#2B241D] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Pronunciation Controls */}
        <div className="flex flex-wrap items-center gap-2.5 py-4 border-b border-[#EFE7D6] dark:border-[#342C24]">
          <button
            type="button"
            onClick={() => handleSpeak('en-US')}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#FAF5E8] dark:bg-[#2A231C] border border-[#E8DFCE] dark:border-[#342C24] text-xs font-medium hover:bg-[#F6D878] hover:text-[#2B2520] transition-colors cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>{playingAccent === 'en-US' ? 'Đang phát US...' : 'Phát âm US'}</span>
          </button>
          <button
            type="button"
            onClick={() => handleSpeak('en-GB')}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#FAF5E8] dark:bg-[#2A231C] border border-[#E8DFCE] dark:border-[#342C24] text-xs font-medium hover:bg-[#F6D878] hover:text-[#2B2520] transition-colors cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>{playingAccent === 'en-GB' ? 'Đang phát UK...' : 'Phát âm UK'}</span>
          </button>
          <button
            type="button"
            onClick={() => recordWordReview(word, 'good')}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#F6D878] text-[#2B2520] text-xs font-semibold hover:brightness-95 transition-all cursor-pointer ml-auto"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Đánh dấu đã ôn</span>
          </button>
        </div>

        {/* Meanings & Definition */}
        <div className="py-5 space-y-4 border-b border-[#EFE7D6] dark:border-[#342C24]">
          <div>
            <p className="text-xs font-medium text-[#8A7F73] dark:text-[#A69B8E] mb-1">
              Nghĩa tiếng Việt
            </p>
            <p className="text-lg font-semibold text-[#2B2520] dark:text-[#F6F1E7]">
              {word.meaningVi}
            </p>
          </div>

          {word.definitionEn && (
            <div>
              <p className="text-xs font-medium text-[#8A7F73] dark:text-[#A69B8E] mb-1">
                Định nghĩa tiếng Anh
              </p>
              <p className="text-sm text-[#4A4239] dark:text-[#D5CBBF] leading-relaxed">
                {word.definitionEn}
              </p>
            </div>
          )}

          {word.exampleEn && (
            <div className="rounded-xl bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24] p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-[#2B2520] dark:text-[#F6F1E7]">
                    “{word.exampleEn}”
                  </p>
                  {word.exampleVi && (
                    <p className="text-xs text-[#6E655B] dark:text-[#A69B8E] mt-1.5">
                      {word.exampleVi}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => playPronunciation(word.exampleEn, profile.preferredAccent, false)}
                  aria-label="Nghe câu ví dụ"
                  className="p-2 rounded-lg text-[#6E655B] hover:text-[#2B2520] dark:text-[#A69B8E] dark:hover:text-[#F6F1E7] hover:bg-[#EFE7D6] dark:hover:bg-[#2A231C] shrink-0 cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Lexical Relations */}
        <div className="py-5 grid grid-cols-1 sm:grid-cols-2 gap-5 border-b border-[#EFE7D6] dark:border-[#342C24]">
          <div>
            <p className="text-xs font-medium text-[#8A7F73] dark:text-[#A69B8E] mb-1.5">
              Từ đồng nghĩa (Synonyms)
            </p>
            <p className="text-sm text-[#2B2520] dark:text-[#F6F1E7]">
              {word.synonyms.length > 0 ? word.synonyms.join(' · ') : 'Chưa cập nhật'}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-[#8A7F73] dark:text-[#A69B8E] mb-1.5">
              Từ trái nghĩa (Antonyms)
            </p>
            <p className="text-sm text-[#2B2520] dark:text-[#F6F1E7]">
              {word.antonyms.length > 0 ? word.antonyms.join(' · ') : 'Không có / ít dùng'}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-[#8A7F73] dark:text-[#A69B8E] mb-1.5">
              Cụm từ đi kèm (Collocations)
            </p>
            <p className="text-sm text-[#2B2520] dark:text-[#F6F1E7]">
              {word.collocations.length > 0 ? word.collocations.join(' · ') : 'Chưa cập nhật'}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-[#8A7F73] dark:text-[#A69B8E] mb-1.5">
              Gia đình từ (Word Family)
            </p>
            <p className="text-sm text-[#2B2520] dark:text-[#F6F1E7]">
              {word.wordFamily.length > 0 ? word.wordFamily.join(' · ') : 'Chưa cập nhật'}
            </p>
          </div>
        </div>

        {/* Personal Memory Note & AI Link */}
        <div className="pt-5 space-y-3">
          <div className="flex items-center justify-between">
            <label
              htmlFor="vocab-note-input"
              className="text-xs font-medium text-[#8A7F73] dark:text-[#A69B8E]"
            >
              Ghi chú & Mẹo ghi nhớ cá nhân
            </label>
            {noteSaved && (
              <span className="text-xs text-emerald-700 dark:text-emerald-400">Đã lưu ghi chú</span>
            )}
          </div>
          <textarea
            id="vocab-note-input"
            rows={2}
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            placeholder="Thêm liên tưởng, mẹo nhớ hoặc ngữ cảnh gặp từ này..."
            className="w-full rounded-xl bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#D6B146]"
          />
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            {onAskAI ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onAskAI(word.word);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#E8DFCE] dark:border-[#342C24] text-xs font-medium hover:bg-[#FAF5E8] dark:hover:bg-[#2A231C] transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Giải thích sâu hơn với AI</span>
              </button>
            ) : (
              <span />
            )}
            <button
              type="button"
              onClick={handleSaveNote}
              className="px-4 py-2 rounded-xl bg-[#2B2520] dark:bg-[#F6D878] text-white dark:text-[#2B2520] text-xs font-medium hover:opacity-90 transition-opacity cursor-pointer"
            >
              Lưu ghi chú
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
