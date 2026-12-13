import React, { useState } from 'react';
import { CheckCircle2, Cloud, LogIn, LogOut, Moon, Sun, Volume2 } from 'lucide-react';
import { useVocaby } from '../context/VocabyContext';
import { playPronunciation } from '../utils/audio';

export const SettingsAccount: React.FC = () => {
  const {
    user,
    syncing,
    syncError,
    profile,
    statsSummary,
    signInWithGoogle,
    signOut,
    updateProfileSettings,
  } = useVocaby();

  const [displayName, setDisplayName] = useState(profile.displayName);
  const [dailyGoal, setDailyGoal] = useState(profile.dailyGoal);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfileSettings({
      displayName: displayName.trim() || profile.displayName,
      dailyGoal: Number(dailyGoal) || 15,
    });
    setSavedMsg('Đã lưu hồ sơ và mục tiêu học tập.');
    setTimeout(() => setSavedMsg(null), 2200);
  };

  return (
    <div className="space-y-8 max-w-3xl mx-auto">
      {/* Header */}
      <div className="pb-5 border-b border-[#E8DFCE] dark:border-[#342C24]">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
          Tài khoản &amp; Cài đặt
        </h1>
        <p className="text-sm text-[#6E655B] dark:text-[#A69B8E] mt-1">
          Quản lý hồ sơ cá nhân, đồng bộ dữ liệu đám mây, mục tiêu hằng ngày và giao diện Sáng / Tối.
        </p>
      </div>

      {/* Account & Sync Card */}
      <section className="rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl overflow-hidden bg-[#F8E9C8] border border-[#E8DFCE] dark:border-[#342C24] shrink-0">
              <img
                src={profile.photoURL}
                alt={profile.displayName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold">{profile.displayName}</h2>
              <p className="text-xs text-[#6E655B] dark:text-[#A69B8E] mt-0.5 flex items-center gap-1.5">
                {user ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>{user.email} · Đã đồng bộ dữ liệu</span>
                  </>
                ) : (
                  <>
                    <Cloud className="w-3.5 h-3.5" />
                    <span>Chưa đăng nhập · Dữ liệu đang lưu trên trình duyệt</span>
                  </>
                )}
              </p>
              <p className="font-mono-tabular text-xs text-[#7B7064] dark:text-[#A69B8E] mt-1">
                {statsSummary.learnedCount} từ đã học · {statsSummary.masteredCount} từ đã thuộc ·{' '}
                {profile.totalXP} XP
              </p>
            </div>
          </div>

          {user ? (
            <button
              type="button"
              onClick={signOut}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#E8DFCE] dark:border-[#342C24] text-xs font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer self-start sm:self-auto"
            >
              <LogOut className="w-4 h-4" />
              <span>Đăng xuất</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => signInWithGoogle()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F6D878] text-[#2B2520] text-xs font-semibold hover:brightness-95 cursor-pointer self-start sm:self-auto"
            >
              <LogIn className="w-4 h-4" />
              <span>Đăng nhập / Đăng ký bằng Google</span>
            </button>
          )}
        </div>

        {syncing && (
          <p className="text-xs text-[#7B7064] dark:text-[#A69B8E]">
            Đang đồng bộ tiến độ học tập với cơ sở dữ liệu đám mây...
          </p>
        )}
        {syncError && (
          <p className="text-xs text-rose-700 dark:text-rose-400">
            Lưu ý đồng bộ: {syncError}
          </p>
        )}
      </section>

      {/* Profile & Daily Goal Form */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-6 space-y-5"
      >
        <h2 className="font-display text-lg font-semibold">Hồ sơ &amp; Mục tiêu học tập</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="profile-name" className="block text-xs font-medium mb-1.5">
              Tên hiển thị
            </label>
            <input
              id="profile-name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={80}
              className="w-full h-11 px-4 rounded-xl bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24] text-sm focus:outline-none focus:border-[#D6B146]"
            />
          </div>

          <div>
            <label htmlFor="daily-goal" className="block text-xs font-medium mb-1.5">
              Mục tiêu từ mới mỗi ngày (5–100)
            </label>
            <input
              id="daily-goal"
              type="number"
              min={5}
              max={100}
              value={dailyGoal}
              onChange={(e) => setDailyGoal(Number(e.target.value))}
              className="w-full h-11 px-4 rounded-xl bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24] text-sm font-mono-tabular focus:outline-none focus:border-[#D6B146]"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {[10, 15, 20, 30, 50].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setDailyGoal(preset)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono-tabular font-medium cursor-pointer ${
                dailyGoal === preset
                  ? 'bg-[#F6D878] text-[#2B2520]'
                  : 'bg-[#FAF5E8] dark:bg-[#191511] text-[#6E655B] dark:text-[#A69B8E]'
              }`}
            >
              {preset} từ/ngày
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between pt-2">
          {savedMsg ? (
            <span className="text-xs text-emerald-700 dark:text-emerald-400">{savedMsg}</span>
          ) : (
            <span />
          )}
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[#F6D878] text-[#2B2520] text-sm font-semibold hover:brightness-95 cursor-pointer"
          >
            Lưu thay đổi
          </button>
        </div>
      </form>

      {/* Theme & Pronunciation Preferences */}
      <section className="rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold">Giao diện hiển thị</h2>
            <p className="text-xs text-[#6E655B] dark:text-[#A69B8E] mt-0.5">
              Chuyển đổi linh hoạt giữa Light Mode (Kem tối giản) và Dark Mode (Espresso dịu mắt)
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24] self-start">
            <button
              type="button"
              onClick={() => updateProfileSettings({ theme: 'light' })}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer ${
                profile.theme === 'light'
                  ? 'bg-[#F6D878] text-[#2B2520]'
                  : 'text-[#6E655B] dark:text-[#A69B8E]'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>Light Mode</span>
            </button>
            <button
              type="button"
              onClick={() => updateProfileSettings({ theme: 'dark' })}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer ${
                profile.theme === 'dark'
                  ? 'bg-[#F6D878] text-[#2B2520]'
                  : 'text-[#6E655B] dark:text-[#A69B8E]'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>Dark Mode</span>
            </button>
          </div>
        </div>

        <div className="pt-5 border-t border-[#EFE7D6] dark:border-[#342C24] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold">Giọng phát âm mặc định</h2>
            <p className="text-xs text-[#6E655B] dark:text-[#A69B8E] mt-0.5">
              Áp dụng cho Flashcards, Practice Listening và Kho từ vựng
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24]">
              <button
                type="button"
                onClick={() => updateProfileSettings({ preferredAccent: 'en-US' })}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                  profile.preferredAccent === 'en-US'
                    ? 'bg-[#F6D878] text-[#2B2520]'
                    : 'text-[#6E655B] dark:text-[#A69B8E]'
                }`}
              >
                Anh - Mỹ (US)
              </button>
              <button
                type="button"
                onClick={() => updateProfileSettings({ preferredAccent: 'en-GB' })}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                  profile.preferredAccent === 'en-GB'
                    ? 'bg-[#F6D878] text-[#2B2520]'
                    : 'text-[#6E655B] dark:text-[#A69B8E]'
                }`}
              >
                Anh - Anh (UK)
              </button>
            </div>
            <button
              type="button"
              onClick={() => playPronunciation('serene', profile.preferredAccent)}
              aria-label="Nghe thử giọng phát âm"
              className="w-9 h-9 rounded-xl bg-[#FAF5E8] dark:bg-[#2A231C] border border-[#E8DFCE] dark:border-[#342C24] flex items-center justify-center hover:bg-[#F6D878] hover:text-[#2B2520] cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
