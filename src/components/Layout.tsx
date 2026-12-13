import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Bell,
  BookMarked,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Layers,
  LayoutDashboard,
  Menu,
  Moon,
  Search,
  Settings,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { AppTab } from '../types/vocab';
import { useVocaby } from '../context/VocabyContext';

interface LayoutProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  globalSearch: string;
  onGlobalSearchChange: (q: string) => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{ id: AppTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'vocabulary', label: 'Vocabulary', icon: BookOpen },
  { id: 'flashcards', label: 'Flashcards', icon: Layers },
  { id: 'practice', label: 'Practice', icon: ClipboardCheck },
  { id: 'review', label: "Today's Review", icon: CalendarClock },
  { id: 'my-vocab', label: 'My Vocabulary', icon: BookMarked },
  { id: 'statistics', label: 'Statistics', icon: BarChart3 },
  { id: 'ai-assistant', label: 'AI Assistant', icon: Sparkles },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const Layout: React.FC<LayoutProps> = ({
  activeTab,
  onSelectTab,
  globalSearch,
  onGlobalSearchChange,
  children,
}) => {
  const { profile, user, dueReviewWords, todayLog, updateProfileSettings, signInWithGoogle, signOut } =
    useVocaby();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleNavClick = (tab: AppTab) => {
    onSelectTab(tab);
    setMobileMenuOpen(false);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && globalSearch.trim()) {
      onSelectTab('vocabulary');
    }
  };

  const dailyGoalRemaining = Math.max(0, profile.dailyGoal - todayLog.wordsLearned);

  const notifications = [
    {
      id: 'due',
      title:
        dueReviewWords.length > 0
          ? `${dueReviewWords.length} từ đang chờ ôn tập hôm nay`
          : 'Bạn đã hoàn thành toàn bộ lịch ôn hôm nay',
      detail:
        dueReviewWords.length > 0
          ? 'Thuật toán lặp lại ngắt quãng ưu tiên những từ sắp quên.'
          : 'Tuyệt vời! Bạn có thể học thêm từ mới trong thư viện.',
      actionTab: 'review' as AppTab,
      actionLabel: dueReviewWords.length > 0 ? 'Ôn ngay' : 'Xem lịch',
    },
    {
      id: 'goal',
      title:
        dailyGoalRemaining > 0
          ? `Còn ${dailyGoalRemaining} từ để đạt mục tiêu hôm nay`
          : `Đã đạt mục tiêu ${profile.dailyGoal} từ mỗi ngày`,
      detail: `Tiến độ hiện tại: ${todayLog.wordsLearned}/${profile.dailyGoal} từ mới.`,
      actionTab: 'flashcards' as AppTab,
      actionLabel: 'Học thẻ mới',
    },
    {
      id: 'streak',
      title: `Chuỗi học tập ${profile.streakCount} ngày liên tiếp`,
      detail: `Kỷ lục cao nhất của bạn: ${profile.bestStreak} ngày.`,
      actionTab: 'statistics' as AppTab,
      actionLabel: 'Xem thống kê',
    },
  ];

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-[#FAF5E8] dark:bg-[#1C1814] border-r border-[#E8DFCE] dark:border-[#342C24]">
      {/* Brand Lockup */}
      <div className="h-16 px-6 flex items-center justify-between border-b border-[#E8DFCE] dark:border-[#342C24]">
        <button
          type="button"
          onClick={() => handleNavClick('dashboard')}
          className="flex items-center gap-2.5 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D6B146] rounded-lg"
        >
          <span className="w-8 h-8 rounded-lg bg-[#F6D878] text-[#2B2520] font-display font-bold text-base flex items-center justify-center shrink-0">
            T
          </span>
          <span className="font-display font-bold text-base tracking-tight text-[#2B2520] dark:text-[#F6F1E7] whitespace-nowrap">
            TOLINE.VOCAB
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-2 rounded-lg text-[#6E655B] hover:text-[#2B2520] dark:text-[#A69B8E] dark:hover:text-[#F6F1E7]"
          aria-label="Đóng menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-1" aria-label="Điều hướng chính">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-[#F6D878] text-[#2B2520]'
                  : 'text-[#5C5349] dark:text-[#BFB5A7] hover:bg-[#F2E9D5] dark:hover:bg-[#28221C] hover:text-[#2B2520] dark:hover:text-[#F6F1E7]'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === 'review' && dueReviewWords.length > 0 && (
                <span
                  className={`font-mono-tabular text-xs font-medium ${
                    isActive ? 'text-[#2B2520]' : 'text-[#8C7A5B] dark:text-[#D6B146]'
                  }`}
                >
                  {dueReviewWords.length}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Daily Goal Compact Footer */}
      <div className="p-4 border-t border-[#E8DFCE] dark:border-[#342C24]">
        <div className="rounded-xl bg-[#FFFDF8] dark:bg-[#241F1A] border border-[#E8DFCE] dark:border-[#342C24] p-3.5">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="text-[#6E655B] dark:text-[#A69B8E] font-medium">Mục tiêu hôm nay</span>
            <span className="font-mono-tabular font-semibold text-[#2B2520] dark:text-[#F6F1E7]">
              {todayLog.wordsLearned}/{profile.dailyGoal}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-[#EFE7D6] dark:bg-[#342C24] overflow-hidden">
            <div
              className="h-full bg-[#F6D878] transition-all duration-300"
              style={{
                width: `${Math.min(100, Math.round((todayLog.wordsLearned / Math.max(1, profile.dailyGoal)) * 100))}%`,
              }}
            />
          </div>
          <p className="mt-2 text-xs text-[#6E655B] dark:text-[#A69B8E]">
            Streak hiện tại: <strong className="text-[#2B2520] dark:text-[#F6F1E7] font-mono-tabular">{profile.streakCount} ngày</strong>
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#FFFDF8] dark:bg-[#171411] text-[#2B2520] dark:text-[#F6F1E7]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile / Tablet Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[82vw] h-full z-10">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 lg:px-8 bg-[#FFFDF8]/95 dark:bg-[#171411]/95 backdrop-blur-sm border-b border-[#E8DFCE] dark:border-[#342C24] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 max-w-xl">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-[#E8DFCE] dark:border-[#342C24] text-[#2B2520] dark:text-[#F6F1E7] hover:bg-[#FAF5E8] dark:hover:bg-[#241F1A]"
              aria-label="Mở menu điều hướng"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#8A7F73] dark:text-[#9E9284] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => {
                  onGlobalSearchChange(e.target.value);
                  if (activeTab !== 'vocabulary' && e.target.value.trim().length > 0) {
                    onSelectTab('vocabulary');
                  }
                }}
                onKeyDown={handleSearchKeyDown}
                placeholder="Tìm từ vựng, nghĩa tiếng Việt, IPA..."
                aria-label="Tìm kiếm từ vựng"
                className="w-full h-10 pl-10 pr-4 rounded-xl bg-[#FAF5E8] dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] text-sm text-[#2B2520] dark:text-[#F6F1E7] placeholder:text-[#8A7F73] dark:placeholder:text-[#8A7F73] focus:outline-none focus:border-[#D6B146]"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Light/Dark Toggle */}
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

            {/* Notifications */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setAccountOpen(false);
                }}
                aria-label="Thông báo học tập"
                className="relative w-10 h-10 rounded-xl border border-[#E8DFCE] dark:border-[#342C24] bg-[#FAF5E8] dark:bg-[#211C17] flex items-center justify-center text-[#5C5349] dark:text-[#D5CBBF] hover:bg-[#F3EAD3] dark:hover:bg-[#2C251F] transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {dueReviewWords.length > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#F6D878] text-[#2B2520] text-[10px] font-mono-tabular font-semibold flex items-center justify-center">
                    {dueReviewWords.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] shadow-lg p-4 z-50">
                  <div className="flex items-center justify-between pb-3 border-b border-[#EFE7D6] dark:border-[#342C24]">
                    <h3 className="font-display font-semibold text-sm">Thông báo học tập</h3>
                    <span className="text-xs text-[#6E655B] dark:text-[#A69B8E]">Hôm nay</span>
                  </div>
                  <div className="divide-y divide-[#EFE7D6] dark:divide-[#342C24]">
                    {notifications.map((n) => (
                      <div key={n.id} className="py-3 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#2B2520] dark:text-[#F6F1E7]">
                            {n.title}
                          </p>
                          <p className="text-xs text-[#6E655B] dark:text-[#A69B8E] mt-0.5">
                            {n.detail}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectTab(n.actionTab);
                            setNotifOpen(false);
                          }}
                          className="shrink-0 px-2.5 py-1 rounded-lg bg-[#FAF5E8] dark:bg-[#2C251F] text-xs font-medium text-[#2B2520] dark:text-[#F6F1E7] hover:bg-[#F6D878] hover:text-[#2B2520] transition-colors cursor-pointer"
                        >
                          {n.actionLabel}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Avatar & Account Popover */}
            <div className="relative" ref={accountRef}>
              <button
                type="button"
                onClick={() => {
                  setAccountOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2.5 pl-1.5 pr-3 py-1 rounded-xl border border-[#E8DFCE] dark:border-[#342C24] bg-[#FAF5E8] dark:bg-[#211C17] hover:bg-[#F3EAD3] dark:hover:bg-[#2C251F] transition-colors cursor-pointer"
              >
                <div className="w-8 h-8 rounded-lg overflow-hidden bg-[#F8E9C8] shrink-0 flex items-center justify-center">
                  <img
                    src={profile.photoURL}
                    alt={profile.displayName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = 'none';
                    }}
                  />
                </div>
                <span className="hidden sm:inline text-xs font-medium max-w-[110px] truncate">
                  {profile.displayName}
                </span>
              </button>

              {accountOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-white dark:bg-[#211C17] border border-[#E8DFCE] dark:border-[#342C24] shadow-lg p-4 z-50">
                  <div className="pb-3 border-b border-[#EFE7D6] dark:border-[#342C24]">
                    <p className="text-sm font-semibold truncate">{profile.displayName}</p>
                    <p className="text-xs text-[#6E655B] dark:text-[#A69B8E] mt-0.5 flex items-center gap-1.5">
                      {user ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          <span className="truncate">{user.email ?? 'Đã đồng bộ đám mây'}</span>
                        </>
                      ) : (
                        <span>Chế độ lưu trên thiết bị</span>
                      )}
                    </p>
                  </div>
                  <div className="pt-3 space-y-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectTab('settings');
                        setAccountOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg text-sm hover:bg-[#FAF5E8] dark:hover:bg-[#2A231D] transition-colors cursor-pointer"
                    >
                      Hồ sơ & Cài đặt mục tiêu
                    </button>
                    {user ? (
                      <button
                        type="button"
                        onClick={() => {
                          signOut();
                          setAccountOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 rounded-lg text-sm text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                      >
                        Đăng xuất
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          signInWithGoogle();
                          setAccountOpen(false);
                        }}
                        className="w-full text-center px-3 py-2 rounded-xl bg-[#F6D878] text-[#2B2520] text-sm font-medium hover:brightness-95 transition-all cursor-pointer"
                      >
                        Đăng nhập Google để đồng bộ
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Content Viewport */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
};
