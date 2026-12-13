import React, { useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  Bookmark,
  Download,
  Edit3,
  FolderPlus,
  Plus,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { CEFR_LEVELS, VOCAB_TOPICS } from '../data/sampleVocab';
import { CefrLevel, VocabWord } from '../types/vocab';
import { useVocaby } from '../context/VocabyContext';
import { playPronunciation } from '../utils/audio';

interface MyVocabularyProps {
  onSelectWord: (word: VocabWord) => void;
}

const EMPTY_FORM = {
  word: '',
  ipa: '',
  partOfSpeech: 'noun',
  meaningVi: '',
  definitionEn: '',
  topic: 'Education',
  cefr: 'B1' as CefrLevel,
  deckId: '',
  exampleEn: '',
  exampleVi: '',
  synonyms: '',
  antonyms: '',
  collocations: '',
  wordFamily: '',
  note: '',
};

export const MyVocabulary: React.FC<MyVocabularyProps> = ({ onSelectWord }) => {
  const {
    allWords,
    customWords,
    customDecks,
    profile,
    addCustomWord,
    updateCustomWord,
    deleteCustomWord,
    importCustomWords,
    createCustomDeck,
    deleteCustomDeck,
    toggleFavorite,
  } = useVocaby();

  const [viewTab, setViewTab] = useState<'custom' | 'favorites' | 'decks'>('custom');
  const [selectedDeckFilter, setSelectedDeckFilter] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [deckModalOpen, setDeckModalOpen] = useState(false);
  const [deckName, setDeckName] = useState('');
  const [deckDesc, setDeckDesc] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const favoriteWords = useMemo(() => allWords.filter((w) => w.isFavorite), [allWords]);

  const displayedCustomWords = useMemo(() => {
    if (selectedDeckFilter === 'all') return customWords;
    return customWords.filter((w) => w.deckId === selectedDeckFilter);
  }, [customWords, selectedDeckFilter]);

  const openAddModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (w: VocabWord) => {
    setEditingId(w.id);
    setForm({
      word: w.word,
      ipa: w.ipa,
      partOfSpeech: w.partOfSpeech,
      meaningVi: w.meaningVi,
      definitionEn: w.definitionEn,
      topic: w.topic,
      cefr: w.cefr,
      deckId: w.deckId ?? '',
      exampleEn: w.exampleEn,
      exampleVi: w.exampleVi,
      synonyms: w.synonyms.join(', '),
      antonyms: w.antonyms.join(', '),
      collocations: w.collocations.join(', '),
      wordFamily: w.wordFamily.join(', '),
      note: w.note ?? '',
    });
    setModalOpen(true);
  };

  const splitCsvList = (raw: string): string[] =>
    raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);

  const handleSaveWord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.word.trim() || !form.meaningVi.trim()) return;
    const payload = {
      word: form.word.trim(),
      ipa: form.ipa.trim(),
      partOfSpeech: form.partOfSpeech.trim() || 'noun',
      meaningVi: form.meaningVi.trim(),
      definitionEn: form.definitionEn.trim(),
      topic: form.topic,
      cefr: form.cefr,
      deckId: form.deckId,
      exampleEn: form.exampleEn.trim(),
      exampleVi: form.exampleVi.trim(),
      synonyms: splitCsvList(form.synonyms),
      antonyms: splitCsvList(form.antonyms),
      collocations: splitCsvList(form.collocations),
      wordFamily: splitCsvList(form.wordFamily),
      note: form.note.trim(),
      isFavorite: false,
    };

    if (editingId) {
      await updateCustomWord(editingId, payload);
      setStatusMessage(`Đã cập nhật từ “${payload.word}”.`);
    } else {
      await addCustomWord(payload);
      setStatusMessage(`Đã thêm từ “${payload.word}” vào từ vựng cá nhân.`);
    }
    setModalOpen(false);
  };

  const handleCreateDeck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deckName.trim()) return;
    await createCustomDeck(deckName.trim(), deckDesc.trim(), '#F6D878');
    setDeckName('');
    setDeckDesc('');
    setDeckModalOpen(false);
    setStatusMessage(`Đã tạo bộ từ vựng mới.`);
  };

  const handleExport = (format: 'xlsx' | 'csv') => {
    const source = customWords.length > 0 ? customWords : favoriteWords.length > 0 ? favoriteWords : allWords.slice(0, 15);
    const rows = source.map((w) => ({
      word: w.word,
      ipa: w.ipa,
      partOfSpeech: w.partOfSpeech,
      meaningVi: w.meaningVi,
      definitionEn: w.definitionEn,
      topic: w.topic,
      cefr: w.cefr,
      exampleEn: w.exampleEn,
      exampleVi: w.exampleVi,
      note: w.note ?? '',
    }));
    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'TOLINE.VOCAB');
    if (format === 'csv') {
      XLSX.writeFile(workbook, 'toline_vocab_my_vocabulary.csv', { bookType: 'csv' });
    } else {
      XLSX.writeFile(workbook, 'toline_vocab_my_vocabulary.xlsx');
    }
    setStatusMessage(`Đã xuất ${rows.length} từ ra tệp ${format.toUpperCase()}.`);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data, { type: 'array' });
      const sheetName = workbook.SheetNames[0];
      if (!sheetName) return;
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(workbook.Sheets[sheetName]);
      const mapped = rows
        .map((r) => {
          const word = String(r.word ?? r.Word ?? r.english ?? r.English ?? '').trim();
          const meaningVi = String(
            r.meaningVi ?? r.meaning ?? r.Meaning ?? r.vietnamese ?? r.Vietnamese ?? ''
          ).trim();
          const rawCefr = String(r.cefr ?? r.CEFR ?? 'B1').toUpperCase();
          const cefr: CefrLevel = CEFR_LEVELS.includes(rawCefr as CefrLevel)
            ? (rawCefr as CefrLevel)
            : 'B1';
          return {
            word,
            ipa: String(r.ipa ?? r.IPA ?? '').trim(),
            partOfSpeech: String(r.partOfSpeech ?? r.pos ?? 'noun').trim(),
            meaningVi,
            definitionEn: String(r.definitionEn ?? r.definition ?? '').trim(),
            topic: String(r.topic ?? 'Education').trim(),
            cefr,
            deckId: selectedDeckFilter !== 'all' ? selectedDeckFilter : '',
            exampleEn: String(r.exampleEn ?? r.example ?? '').trim(),
            exampleVi: String(r.exampleVi ?? '').trim(),
            synonyms: [],
            antonyms: [],
            collocations: [],
            wordFamily: [],
            note: String(r.note ?? r.tip ?? '').trim(),
            isFavorite: false,
          };
        })
        .filter((item) => item.word && item.meaningVi);

      const count = await importCustomWords(mapped);
      setViewTab('custom');
      setStatusMessage(
        count > 0
          ? `Đã nhập thành công ${count} từ vựng từ tệp ${file.name}.`
          : 'Không tìm thấy cột word và meaningVi hợp lệ trong tệp.'
      );
    } catch {
      setStatusMessage('Không thể đọc tệp Excel/CSV. Vui lòng kiểm tra lại định dạng.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#E8DFCE] dark:border-[#342C24]">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            My Vocabulary
          </h1>
          <p className="text-sm text-[#6E655B] dark:text-[#A69B8E] mt-1">
            Quản lý từ vựng cá nhân, bộ từ riêng, từ yêu thích, mẹo ghi nhớ và nhập/xuất Excel hoặc CSV.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E8DFCE] dark:border-[#342C24] bg-white dark:bg-[#211C17] text-xs font-medium hover:bg-[#FAF5E8] dark:hover:bg-[#2A231C] cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import Excel/CSV</span>
          </button>
          <button
            type="button"
            onClick={() => handleExport('xlsx')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E8DFCE] dark:border-[#342C24] bg-white dark:bg-[#211C17] text-xs font-medium hover:bg-[#FAF5E8] dark:hover:bg-[#2A231C] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Excel</span>
          </button>
          <button
            type="button"
            onClick={() => handleExport('csv')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E8DFCE] dark:border-[#342C24] bg-white dark:bg-[#211C17] text-xs font-medium hover:bg-[#FAF5E8] dark:hover:bg-[#2A231C] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F6D878] text-[#2B2520] text-xs font-semibold hover:brightness-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm từ mới</span>
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="rounded-xl bg-[#FAF5E8] dark:bg-[#241F1A] border border-[#E8DFCE] dark:border-[#342C24] px-4 py-2.5 text-xs flex items-center justify-between">
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-[#8A7F73] hover:text-[#2B2520] cursor-pointer"
          >
            Đóng
          </button>
        </div>
      )}

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#FAF5E8] dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24]">
          <button
            type="button"
            onClick={() => setViewTab('custom')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
              viewTab === 'custom' ? 'bg-[#F6D878] text-[#2B2520]' : 'text-[#6E655B] dark:text-[#A69B8E]'
            }`}
          >
            Từ tự thêm ({customWords.length})
          </button>
          <button
            type="button"
            onClick={() => setViewTab('favorites')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
              viewTab === 'favorites' ? 'bg-[#F6D878] text-[#2B2520]' : 'text-[#6E655B] dark:text-[#A69B8E]'
            }`}
          >
            Từ yêu thích ({favoriteWords.length})
          </button>
          <button
            type="button"
            onClick={() => setViewTab('decks')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
              viewTab === 'decks' ? 'bg-[#F6D878] text-[#2B2520]' : 'text-[#6E655B] dark:text-[#A69B8E]'
            }`}
          >
            Bộ từ vựng ({customDecks.length})
          </button>
        </div>

        {viewTab === 'custom' && customDecks.length > 0 && (
          <select
            value={selectedDeckFilter}
            onChange={(e) => setSelectedDeckFilter(e.target.value)}
            aria-label="Lọc theo bộ từ vựng"
            className="h-9 px-3 rounded-xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] text-xs font-medium"
          >
            <option value="all">Tất cả bộ từ</option>
            {customDecks.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Tab 1: Custom Words */}
      {viewTab === 'custom' && (
        <>
          {displayedCustomWords.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-12 text-center">
              <p className="text-base font-semibold">Bạn chưa có từ vựng tự thêm nào</p>
              <p className="text-sm text-[#6E655B] dark:text-[#A69B8E] mt-1">
                Thêm từ mới thủ công hoặc nhập hàng loạt từ tệp Excel / CSV (cột word, meaningVi, ipa, topic, cefr).
              </p>
              <button
                type="button"
                onClick={openAddModal}
                className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F6D878] text-[#2B2520] text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Thêm từ đầu tiên</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {displayedCustomWords.map((w) => (
                <article
                  key={w.id}
                  onClick={() => onSelectWord(w)}
                  className="rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-5 hover:border-[#D6B146] transition-colors cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#7B7064] dark:text-[#A69B8E]">
                        {w.cefr} · {w.partOfSpeech} · {w.topic}
                      </p>
                      <h3 className="font-display text-xl font-bold mt-1">{w.word}</h3>
                      {w.ipa && (
                        <p className="font-mono-tabular text-xs text-[#7B7064] dark:text-[#A69B8E]">
                          {w.ipa}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          playPronunciation(w.word, profile.preferredAccent);
                        }}
                        aria-label={`Phát âm ${w.word}`}
                        className="w-8 h-8 rounded-lg bg-[#FAF5E8] dark:bg-[#2A231C] flex items-center justify-center hover:bg-[#F6D878] hover:text-[#2B2520] cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditModal(w);
                        }}
                        aria-label={`Sửa ${w.word}`}
                        className="w-8 h-8 rounded-lg bg-[#FAF5E8] dark:bg-[#2A231C] flex items-center justify-center hover:bg-[#F6D878] hover:text-[#2B2520] cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteCustomWord(w.id);
                        }}
                        aria-label={`Xóa ${w.word}`}
                        className="w-8 h-8 rounded-lg bg-[#FAF5E8] dark:bg-[#2A231C] text-rose-700 dark:text-rose-400 flex items-center justify-center hover:bg-rose-100 dark:hover:bg-rose-950/40 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="mt-3 text-sm font-medium">{w.meaningVi}</p>
                  {w.note && (
                    <p className="mt-2 text-xs text-[#6E655B] dark:text-[#A69B8E]">
                      Mẹo nhớ: {w.note}
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {/* Tab 2: Favorites */}
      {viewTab === 'favorites' && (
        <>
          {favoriteWords.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-12 text-center">
              <p className="text-base font-semibold">Chưa có từ yêu thích nào</p>
              <p className="text-sm text-[#6E655B] dark:text-[#A69B8E] mt-1">
                Nhấn biểu tượng đánh dấu ở thư viện hoặc Flashcards để lưu từ quan trọng vào đây.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {favoriteWords.map((w) => (
                <article
                  key={w.id}
                  onClick={() => onSelectWord(w)}
                  className="rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-5 hover:border-[#D6B146] transition-colors cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs text-[#7B7064] dark:text-[#A69B8E]">
                        {w.cefr} · {w.topic}
                      </p>
                      <h3 className="font-display text-lg font-bold mt-1">{w.word}</h3>
                      <p className="font-mono-tabular text-xs text-[#7B7064] dark:text-[#A69B8E]">
                        {w.ipa}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFavorite(w);
                      }}
                      aria-label="Bỏ yêu thích"
                      className="w-8 h-8 rounded-lg bg-[#F6D878] text-[#2B2520] flex items-center justify-center cursor-pointer"
                    >
                      <Bookmark className="w-3.5 h-3.5" fill="currentColor" />
                    </button>
                  </div>
                  <p className="mt-3 text-sm font-medium">{w.meaningVi}</p>
                  {w.note && (
                    <p className="mt-1.5 text-xs text-[#6E655B] dark:text-[#A69B8E] line-clamp-2">
                      Ghi chú: {w.note}
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {/* Tab 3: Personal Decks */}
      {viewTab === 'decks' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setDeckModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F6D878] text-[#2B2520] text-xs font-semibold cursor-pointer"
            >
              <FolderPlus className="w-4 h-4" />
              <span>Tạo bộ từ mới</span>
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {customDecks.map((deck) => {
              const count = customWords.filter((w) => w.deckId === deck.id).length;
              return (
                <div
                  key={deck.id}
                  className="rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display font-semibold text-base">{deck.name}</h3>
                      <button
                        type="button"
                        onClick={() => deleteCustomDeck(deck.id)}
                        aria-label={`Xóa bộ ${deck.name}`}
                        className="p-1.5 rounded-lg text-[#7B7064] hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-[#6E655B] dark:text-[#A69B8E] mt-1">
                      {deck.description || 'Bộ sưu tập từ vựng cá nhân.'}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-[#EFE7D6] dark:border-[#342C24] text-xs">
                    <span className="font-mono-tabular text-[#6E655B] dark:text-[#A69B8E]">
                      {count} từ cá nhân
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDeckFilter(deck.id);
                        setViewTab('custom');
                      }}
                      className="font-medium text-[#9A7414] dark:text-[#F6D878] hover:underline cursor-pointer"
                    >
                      Mở bộ từ →
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Add/Edit Word Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSaveWord}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#FFFDF8] dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#EFE7D6] dark:border-[#342C24]">
              <h2 className="font-display text-lg font-bold">
                {editingId ? 'Chỉnh sửa từ vựng' : 'Thêm từ vựng mới'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-[#6E655B] hover:text-[#2B2520] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Từ tiếng Anh *</label>
                <input
                  required
                  value={form.word}
                  onChange={(e) => setForm({ ...form, word: e.target.value })}
                  placeholder="vd: articulate"
                  className="w-full h-10 px-3 rounded-xl bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Phiên âm IPA</label>
                <input
                  value={form.ipa}
                  onChange={(e) => setForm({ ...form, ipa: e.target.value })}
                  placeholder="vd: /ɑːˈtɪk.jə.lət/"
                  className="w-full h-10 px-3 rounded-xl bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24] text-sm font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Nghĩa tiếng Việt *</label>
                <input
                  required
                  value={form.meaningVi}
                  onChange={(e) => setForm({ ...form, meaningVi: e.target.value })}
                  placeholder="vd: lưu loát, rõ ràng"
                  className="w-full h-10 px-3 rounded-xl bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Loại từ</label>
                <input
                  value={form.partOfSpeech}
                  onChange={(e) => setForm({ ...form, partOfSpeech: e.target.value })}
                  placeholder="noun / verb / adjective"
                  className="w-full h-10 px-3 rounded-xl bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Chủ đề</label>
                <select
                  value={form.topic}
                  onChange={(e) => setForm({ ...form, topic: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24] text-sm"
                >
                  {VOCAB_TOPICS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Trình độ CEFR</label>
                <select
                  value={form.cefr}
                  onChange={(e) => setForm({ ...form, cefr: e.target.value as CefrLevel })}
                  className="w-full h-10 px-3 rounded-xl bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24] text-sm"
                >
                  {CEFR_LEVELS.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {customDecks.length > 0 && (
              <div>
                <label className="block text-xs font-medium mb-1">Bộ từ cá nhân</label>
                <select
                  value={form.deckId}
                  onChange={(e) => setForm({ ...form, deckId: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24] text-sm"
                >
                  <option value="">Không gắn bộ từ cụ thể</option>
                  {customDecks.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium mb-1">Định nghĩa tiếng Anh</label>
              <input
                value={form.definitionEn}
                onChange={(e) => setForm({ ...form, definitionEn: e.target.value })}
                placeholder="Having or showing the ability to speak fluently..."
                className="w-full h-10 px-3 rounded-xl bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24] text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Câu ví dụ (EN)</label>
                <input
                  value={form.exampleEn}
                  onChange={(e) => setForm({ ...form, exampleEn: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Dịch ví dụ (VI)</label>
                <input
                  value={form.exampleVi}
                  onChange={(e) => setForm({ ...form, exampleVi: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">
                Collocations (ngăn cách bằng dấu phẩy)
              </label>
              <input
                value={form.collocations}
                onChange={(e) => setForm({ ...form, collocations: e.target.value })}
                placeholder="vd: articulate speaker, clearly articulate"
                className="w-full h-10 px-3 rounded-xl bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Ghi chú &amp; Mẹo ghi nhớ</label>
              <textarea
                rows={2}
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
                placeholder="Cách nhớ nhanh hoặc lưu ý ngữ cảnh..."
                className="w-full p-3 rounded-xl bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24] text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-[#E8DFCE] dark:border-[#342C24] text-xs font-medium cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#F6D878] text-[#2B2520] text-xs font-semibold hover:brightness-95 cursor-pointer"
              >
                {editingId ? 'Lưu thay đổi' : 'Thêm vào từ vựng'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Create Deck Modal */}
      {deckModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setDeckModalOpen(false)}
        >
          <form
            onSubmit={handleCreateDeck}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-[#FFFDF8] dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-6 space-y-4 shadow-xl"
          >
            <h2 className="font-display text-lg font-bold">Tạo bộ từ vựng cá nhân</h2>
            <div>
              <label className="block text-xs font-medium mb-1">Tên bộ từ *</label>
              <input
                required
                value={deckName}
                onChange={(e) => setDeckName(e.target.value)}
                placeholder="vd: Từ vựng Business Email"
                className="w-full h-10 px-3 rounded-xl bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Mô tả ngắn</label>
              <textarea
                rows={2}
                value={deckDesc}
                onChange={(e) => setDeckDesc(e.target.value)}
                placeholder="Mục đích học của bộ từ này..."
                className="w-full p-3 rounded-xl bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24] text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeckModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-[#E8DFCE] dark:border-[#342C24] text-xs font-medium cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#F6D878] text-[#2B2520] text-xs font-semibold cursor-pointer"
              >
                Tạo bộ từ
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
