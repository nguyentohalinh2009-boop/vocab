import React, { useState } from 'react';
import {
  BookOpen,
  CalendarClock,
  Loader2,
  LogIn,
  Moon,
  Sparkles,
  Sun,
  UserPlus,
} from 'lucide-react';
import { useVocaby } from '../context/VocabyContext';

export const AuthGate: React.FC = () => {
  const { profile, signInWithGoogle, updateProfileSettings } = useVocaby();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGoogleAuth = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err);
      if (raw.includes('popup-closed-by-user')) {
        setErrorMsg('Bạn đã đóng cửa sổ đăng nhập. Vui lòng thử lại để tiếp tục.');
      } else if (raw.includes('popup-blocked')) {
        setErrorMsg('Trình duyệt đang chặn cửa sổ bật lên (popup). Hãy cho phép popup và thử lại.');
      } else {
        setErrorMsg('Không thể đăng nhập lúc này. Vui lòng thử lại sau.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFDF8] dark:bg-[#171411] text-[#2B2520] dark:text-[#F6F1E7] flex flex-col">
      {/* Minimal Header */}
      <header className="h-16 px-6 lg:px-10 border-b border-[#E8DFCE] dark:border-[#342C24] flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-lg bg-[#F6D878] text-[#2B2520] font-display font-bold text-base flex items-center justify-center shrink-0">
            T
          </span>
          <span className="font-display font-bold text-base tracking-tight whitespace-nowrap">
            TOLINE.VOCAB
          </span>
        </div>

        <button
          type="button"
          onClick={() =>
            updateProfileSettings({ theme: profile.theme === 'dark' ? 'light' : 'dark' })
          }
          aria-label={profile.theme === 'dark' ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối'}
          className="w-10 h-10 rounded-xl border border-[#E8DFCE] dark:border-[#342C24] bg-[#FAF5E8] dark:bg-[#211C17] flex items-center justify-center text-[#5C5349] dark:text-[#D5CBBF] hover:bg-[#F3EAD3] dark:hover:bg-[#2C251F] transition-colors cursor-pointer"
        >
          {profile.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </header>

      {/* Main Split Gate */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-5xl rounded-3xl border border-[#E8DFCE] dark:border-[#342C24] bg-white dark:bg-[#211C17] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch shadow-sm">
          {/* Left Column: Auth Form */}
          <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-between gap-8">
            <div className="space-y-6">
              {/* Segmented Switch */}
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24]">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setErrorMsg(null);
                  }}
                  className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    mode === 'login'
                      ? 'bg-[#F6D878] text-[#2B2520] font-semibold'
                      : 'text-[#6E655B] dark:text-[#A69B8E]'
                  }`}
                >
                  Đăng nhập
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setErrorMsg(null);
                  }}
                  className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    mode === 'register'
                      ? 'bg-[#F6D878] text-[#2B2520] font-semibold'
                      : 'text-[#6E655B] dark:text-[#A69B8E]'
                  }`}
                >
                  Đăng ký tài khoản
                </button>
              </div>

              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                  {mode === 'login'
                    ? 'Chào mừng trở lại TOLINE.VOCAB'
                    : 'Tạo tài khoản học từ vựng mới'}
                </h1>
                <p className="text-sm text-[#6E655B] dark:text-[#A69B8E] mt-2 leading-relaxed">
                  {mode === 'login'
                    ? 'Đăng nhập bằng tài khoản Google để đồng bộ toàn bộ tiến độ Flashcards, lịch ôn tập và kho từ cá nhân của bạn.'
                    : 'Bắt đầu hành trình chinh phục từ vựng CEFR A1–C2. Tài khoản mới sẽ tự động được khởi tạo khi bạn xác thực Google lần đầu.'}
                </p>
              </div>

              {errorMsg && (
                <div className="rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 px-4 py-3 text-xs text-rose-700 dark:text-rose-300">
                  {errorMsg}
                </div>
              )}

              <button
                type="button"
                disabled={loading}
                onClick={handleGoogleAuth}
                className="w-full h-12 px-5 rounded-xl bg-[#F6D878] text-[#2B2520] font-semibold text-sm hover:brightness-95 disabled:opacity-60 transition-all inline-flex items-center justify-center gap-2.5 cursor-pointer"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : mode === 'login' ? (
                  <LogIn className="w-4 h-4" />
                ) : (
                  <UserPlus className="w-4 h-4" />
                )}
                <span>
                  {loading
                    ? 'Đang xác thực...'
                    : mode === 'login'
                      ? 'Đăng nhập với Google'
                      : 'Đăng ký nhanh bằng Google'}
                </span>
              </button>

              <p className="text-xs text-[#7B7064] dark:text-[#A69B8E] leading-relaxed">
                Dữ liệu học tập được bảo mật theo từng tài khoản riêng biệt và đồng bộ tự động trên máy tính, iPad và điện thoại.
              </p>
            </div>

            {/* Key Benefits List */}
            <div className="pt-6 border-t border-[#EFE7D6] dark:border-[#342C24] space-y-3 text-xs text-[#5C5349] dark:text-[#BFB5A7]">
              <div className="flex items-center gap-2.5">
                <BookOpen className="w-4 h-4 text-[#9A7414] dark:text-[#F6D878] shrink-0" />
                <span>Kho từ vựng chuẩn CEFR A1–C2 kèm IPA, phát âm US/UK và ví dụ</span>
              </div>
              <div className="flex items-center gap-2.5">
                <CalendarClock className="w-4 h-4 text-[#9A7414] dark:text-[#F6D878] shrink-0" />
                <span>Thuật toán lặp lại ngắt quãng SM-2 tự động lên lịch Today&apos;s Review</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 text-[#9A7414] dark:text-[#F6D878] shrink-0" />
                <span>Trợ lý AI giải thích từ, phân biệt cặp từ dễ nhầm và tạo quiz riêng</span>
              </div>
            </div>
          </div>

          {/* Right Column: Editorial Visual */}
          <div className="lg:col-span-6 relative min-h-[240px] lg:min-h-full bg-[#F8E9C8] dark:bg-[#2B231B]">
            <img
              src="/src/assets/images/hero_korean_study_1797154185036.jpg"
              alt="Không gian học từ vựng tối giản TOLINE.VOCAB"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#2B2520]/75 via-[#2B2520]/20 to-transparent flex items-end p-6 sm:p-8">
              <div className="text-white space-y-1">
                <p className="text-xs opacity-85">Minimalist Korean Study Space</p>
                <p className="font-display text-lg font-semibold leading-snug">
                  Ghi nhớ sâu hơn mỗi ngày với không gian học tinh gọn, tập trung và đồng bộ đám mây.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
