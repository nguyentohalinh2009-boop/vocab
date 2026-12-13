import React, { useState } from 'react';
import {
  BookOpen,
  CalendarClock,
  ExternalLink,
  Loader2,
  LogIn,
  Mail,
  Moon,
  Sparkles,
  Sun,
  UserPlus,
} from 'lucide-react';
import { useVocaby } from '../context/VocabyContext';

export const AuthGate: React.FC = () => {
  const { profile, signInWithGoogle, updateProfileSettings } = useVocaby();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [gmailInput, setGmailInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showNewTabHint, setShowNewTabHint] = useState(false);

  const handleGoogleAuth = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = gmailInput.trim();
    if (trimmed && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setErrorMsg('Địa chỉ Gmail chưa đúng định dạng (ví dụ: tenban@gmail.com).');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setShowNewTabHint(false);
    try {
      await signInWithGoogle(trimmed || undefined);
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err);
      if (raw.includes('popup-closed-by-user')) {
        setErrorMsg('Bạn đã đóng cửa sổ đăng nhập Google. Vui lòng thử lại.');
      } else if (raw.includes('popup-blocked') || raw.includes('cancelled-popup-request')) {
        setErrorMsg(
          'Trình duyệt hoặc khung xem trước đang chặn cửa sổ bật lên (popup) của Google.'
        );
        setShowNewTabHint(true);
      } else if (raw.includes('unauthorized-domain')) {
        setErrorMsg(
          `Tên miền hiện tại (${window.location.hostname}) chưa được cấp phép trong Firebase Authentication > Authorized domains.`
        );
      } else {
        setErrorMsg(`Không thể đăng nhập lúc này (${raw}).`);
        setShowNewTabHint(true);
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
          <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-between gap-7">
            <form onSubmit={handleGoogleAuth} className="space-y-5">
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
                    ? 'Đăng nhập vào TOLINE.VOCAB'
                    : 'Đăng ký tài khoản mới'}
                </h1>
                <p className="text-sm text-[#6E655B] dark:text-[#A69B8E] mt-2 leading-relaxed">
                  {mode === 'login'
                    ? 'Nhập địa chỉ Gmail của bạn rồi nhấn nút bên dưới để mở cửa sổ xác thực Google.'
                    : 'Nhập Gmail bạn muốn dùng để đăng ký; tài khoản học tập sẽ được tạo tự động sau khi xác thực Google.'}
                </p>
              </div>

              <div>
                <label htmlFor="gmail-login-input" className="block text-xs font-medium mb-1.5">
                  Địa chỉ Gmail
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#8A7F73] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="gmail-login-input"
                    type="email"
                    value={gmailInput}
                    onChange={(e) => setGmailInput(e.target.value)}
                    placeholder="tenban@gmail.com"
                    autoComplete="email"
                    className="w-full h-11 pl-10 pr-4 rounded-xl bg-[#FAF5E8] dark:bg-[#191511] border border-[#E8DFCE] dark:border-[#342C24] text-sm focus:outline-none focus:border-[#D6B146]"
                  />
                </div>
              </div>

              {errorMsg && (
                <div className="rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 px-4 py-3 text-xs text-rose-700 dark:text-rose-300 space-y-2">
                  <p>{errorMsg}</p>
                  {showNewTabHint && (
                    <a
                      href={window.location.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-semibold underline"
                    >
                      <span>Mở ở tab trình duyệt mới để đăng nhập Google</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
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
                    ? 'Đang mở cửa sổ Gmail...'
                    : mode === 'login'
                      ? 'Tiếp tục đăng nhập bằng Gmail'
                      : 'Tiếp tục đăng ký bằng Gmail'}
                </span>
              </button>

              <p className="text-xs text-[#7B7064] dark:text-[#A69B8E] leading-relaxed">
                Khi nhấn tiếp tục, cửa sổ Google sẽ mở để bạn nhập mật khẩu Gmail hoặc chọn tài khoản Google muốn liên kết.
              </p>
            </form>

            {/* Key Benefits List */}
            <div className="pt-5 border-t border-[#EFE7D6] dark:border-[#342C24] space-y-3 text-xs text-[#5C5349] dark:text-[#BFB5A7]">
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
