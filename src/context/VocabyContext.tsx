import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  GoogleAuthProvider,
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { SAMPLE_VOCAB } from '../data/sampleVocab';
import {
  CefrLevel,
  CustomDeck,
  QuizHistoryEntry,
  ReviewRating,
  StudyLog,
  UserProfile,
  VocabProgress,
  VocabWord,
} from '../types/vocab';
import { calculateNextReview, getTodayDateKey, isDueForReview } from '../utils/srs';

const LOCAL_STORAGE_KEY = 'vocaby_workspace_v1';
const DEFAULT_AVATAR = '/src/assets/images/avatar_vocaby_learner_1797154184133.jpg';

interface LocalWorkspaceState {
  profile: UserProfile;
  progressMap: Record<string, VocabProgress>;
  customWords: VocabWord[];
  customDecks: CustomDeck[];
  studyLogs: Record<string, StudyLog>;
  quizHistory: QuizHistoryEntry[];
  seeded: boolean;
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned || `id_${Date.now()}`;
}

function clampStr(val: string | undefined, max: number): string {
  return (val ?? '').trim().slice(0, max);
}

function clampArray(arr: string[] | undefined, maxItems = 10, maxItemLen = 120): string[] {
  if (!Array.isArray(arr)) return [];
  return arr
    .map((item) => clampStr(String(item), maxItemLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function buildStarterWorkspace(): LocalWorkspaceState {
  const today = new Date();
  const todayKey = getTodayDateKey(today);
  const logs: Record<string, StudyLog> = {};
  const counts = [
    { learned: 4, reviewed: 8, correct: 10, total: 12, mins: 12 },
    { learned: 6, reviewed: 10, correct: 14, total: 16, mins: 18 },
    { learned: 5, reviewed: 12, correct: 15, total: 17, mins: 16 },
    { learned: 8, reviewed: 9, correct: 15, total: 17, mins: 20 },
    { learned: 7, reviewed: 14, correct: 19, total: 21, mins: 22 },
    { learned: 6, reviewed: 11, correct: 15, total: 17, mins: 17 },
    { learned: 4, reviewed: 6, correct: 9, total: 10, mins: 11 },
  ];

  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = getTodayDateKey(d);
    const c = counts[6 - i];
    logs[key] = {
      date: key,
      wordsLearned: c.learned,
      wordsReviewed: c.reviewed,
      correctAnswers: c.correct,
      totalAnswers: c.total,
      minutesStudied: c.mins,
    };
  }

  const nowIso = today.toISOString();
  const pastIso = new Date(today.getTime() - 4 * 60 * 60 * 1000).toISOString();
  const futureIso = new Date(today.getTime() + 4 * 24 * 60 * 60 * 1000).toISOString();

  const progressMap: Record<string, VocabProgress> = {};
  const starterWordIndices = [0, 1, 7, 8, 14, 20, 26, 33, 39, 43];
  starterWordIndices.forEach((idx, pos) => {
    const w = SAMPLE_VOCAB[idx];
    if (!w) return;
    const isDue = pos < 5;
    const isMastered = pos >= 5 && pos < 8;
    progressMap[w.id] = {
      wordId: w.id,
      word: w.word,
      topic: w.topic,
      cefr: w.cefr,
      status: isMastered ? 'mastered' : 'learning',
      easeFactor: isDue ? 2.2 : 2.6,
      intervalDays: isDue ? 1 : isMastered ? 7 : 3,
      repetitions: isMastered ? 4 : isDue ? 1 : 2,
      lapses: isDue && pos === 0 ? 1 : 0,
      nextReviewAt: isDue ? pastIso : futureIso,
      lastReviewedAt: pastIso,
      correctCount: isMastered ? 5 : 2,
      incorrectCount: isDue ? 1 : 0,
      isFavorite: pos === 0 || pos === 3 || pos === 7,
      note: w.note ?? '',
    };
  });

  const defaultDecks: CustomDeck[] = [
    {
      id: 'deck_ielts_core',
      name: 'IELTS Band 7.5+ Essentials',
      description: 'Từ vựng học thuật trọng tâm cho Writing & Speaking.',
      color: '#F6D878',
      createdAt: nowIso,
    },
    {
      id: 'deck_daily_office',
      name: 'Workplace & Design',
      description: 'Từ vựng giao tiếp công sở và thuyết trình sản phẩm.',
      color: '#E8D5B5',
      createdAt: nowIso,
    },
  ];

  const quizHistory: QuizHistoryEntry[] = [
    {
      id: 'quiz_seed_1',
      mode: 'Multiple Choice',
      topic: 'Education',
      score: 4,
      total: 5,
      accuracy: 80,
      createdAt: pastIso,
    },
    {
      id: 'quiz_seed_2',
      mode: 'Listening',
      topic: 'Technology',
      score: 5,
      total: 5,
      accuracy: 100,
      createdAt: nowIso,
    },
  ];

  return {
    profile: {
      uid: 'guest',
      displayName: 'Học viên TOLINE.VOCAB',
      photoURL: DEFAULT_AVATAR,
      dailyGoal: 15,
      theme: 'light',
      preferredAccent: 'en-US',
      streakCount: 7,
      bestStreak: 12,
      lastStudyDate: todayKey,
      totalXP: 420,
    },
    progressMap,
    customWords: [],
    customDecks: defaultDecks,
    studyLogs: logs,
    quizHistory,
    seeded: true,
  };
}

function loadLocalWorkspace(): LocalWorkspaceState {
  if (typeof window === 'undefined') return buildStarterWorkspace();
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) {
      const initial = buildStarterWorkspace();
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<LocalWorkspaceState>;
    const fallback = buildStarterWorkspace();
    return {
      profile: { ...fallback.profile, ...(parsed.profile ?? {}) },
      progressMap: parsed.progressMap ?? fallback.progressMap,
      customWords: Array.isArray(parsed.customWords) ? parsed.customWords : [],
      customDecks: Array.isArray(parsed.customDecks) ? parsed.customDecks : fallback.customDecks,
      studyLogs: parsed.studyLogs ?? fallback.studyLogs,
      quizHistory: Array.isArray(parsed.quizHistory) ? parsed.quizHistory : fallback.quizHistory,
      seeded: true,
    };
  } catch {
    return buildStarterWorkspace();
  }
}

interface VocabyContextValue {
  user: User | null;
  authReady: boolean;
  syncing: boolean;
  syncError: string | null;
  profile: UserProfile;
  allWords: VocabWord[];
  customWords: VocabWord[];
  customDecks: CustomDeck[];
  progressMap: Record<string, VocabProgress>;
  studyLogs: Record<string, StudyLog>;
  quizHistory: QuizHistoryEntry[];
  dueReviewWords: VocabWord[];
  todayLog: StudyLog;
  statsSummary: {
    learnedCount: number;
    masteredCount: number;
    dueCount: number;
    favoriteCount: number;
    overallAccuracy: number;
  };
  signInWithGoogle: (loginHint?: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfileSettings: (patch: Partial<Pick<UserProfile, 'displayName' | 'dailyGoal' | 'theme' | 'preferredAccent'>>) => Promise<void>;
  recordWordReview: (word: VocabWord, rating: ReviewRating) => Promise<{ intervalLabel: string; isCorrect: boolean }>;
  toggleFavorite: (word: VocabWord) => Promise<void>;
  updateWordNote: (word: VocabWord, note: string) => Promise<void>;
  addCustomWord: (input: Omit<VocabWord, 'id' | 'isCustom'>) => Promise<VocabWord>;
  updateCustomWord: (wordId: string, patch: Partial<VocabWord>) => Promise<void>;
  deleteCustomWord: (wordId: string) => Promise<void>;
  importCustomWords: (items: Array<Omit<VocabWord, 'id' | 'isCustom'>>) => Promise<number>;
  createCustomDeck: (name: string, description: string, color: string) => Promise<CustomDeck>;
  deleteCustomDeck: (deckId: string) => Promise<void>;
  recordQuizResult: (mode: string, topic: string, score: number, total: number) => Promise<void>;
}

const VocabyContext = createContext<VocabyContextValue | null>(null);

export const VocabyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [workspace, setWorkspace] = useState<LocalWorkspaceState>(() => loadLocalWorkspace());
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  // Persist local workspace copy whenever it changes
  useEffect(() => {
    try {
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(workspace));
    } catch {
      // Ignore storage quota errors
    }
  }, [workspace]);

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const isDark = workspace.profile.theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
  }, [workspace.profile.theme]);

  // Hydrate user data from Firestore when authenticated
  const hydrateFromCloud = useCallback(async (firebaseUser: User, currentLocal: LocalWorkspaceState) => {
    setSyncing(true);
    setSyncError(null);
    const uid = firebaseUser.uid;
    try {
      const userDocRef = doc(db, 'users', uid);
      let userSnap;
      try {
        userSnap = await getDoc(userDocRef);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${uid}`);
      }

      let cloudProfile: UserProfile;
      if (!userSnap.exists()) {
        cloudProfile = {
          ...currentLocal.profile,
          uid,
          displayName: clampStr(firebaseUser.displayName || currentLocal.profile.displayName, 80) || 'Học viên TOLINE.VOCAB',
          photoURL: clampStr(firebaseUser.photoURL || DEFAULT_AVATAR, 500),
        };
        try {
          await setDoc(userDocRef, {
            ...cloudProfile,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `users/${uid}`);
        }
      } else {
        const d = userSnap.data();
        cloudProfile = {
          uid,
          displayName: String(d.displayName ?? firebaseUser.displayName ?? 'Học viên TOLINE.VOCAB'),
          photoURL: String(d.photoURL ?? firebaseUser.photoURL ?? DEFAULT_AVATAR),
          dailyGoal: Number(d.dailyGoal ?? 15),
          theme: d.theme === 'dark' ? 'dark' : 'light',
          preferredAccent: d.preferredAccent === 'en-GB' ? 'en-GB' : 'en-US',
          streakCount: Number(d.streakCount ?? 0),
          bestStreak: Number(d.bestStreak ?? 0),
          lastStudyDate: String(d.lastStudyDate ?? getTodayDateKey()),
          totalXP: Number(d.totalXP ?? 0),
        };
      }

      // Fetch user subcollections with bounded limits & owner filter
      const progressQ = query(
        collection(db, `users/${uid}/vocabProgress`),
        where('userId', '==', uid),
        limit(250)
      );
      const customWordsQ = query(
        collection(db, `users/${uid}/customWords`),
        where('userId', '==', uid),
        limit(250)
      );
      const decksQ = query(
        collection(db, `users/${uid}/customDecks`),
        where('userId', '==', uid),
        limit(50)
      );
      const logsQ = query(
        collection(db, `users/${uid}/studyLogs`),
        where('userId', '==', uid),
        limit(90)
      );
      const quizQ = query(
        collection(db, `users/${uid}/quizHistory`),
        where('userId', '==', uid),
        limit(50)
      );

      const [progressSnap, customWordsSnap, decksSnap, logsSnap, quizSnap] = await Promise.all([
        getDocs(progressQ).catch((err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/vocabProgress`)),
        getDocs(customWordsQ).catch((err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/customWords`)),
        getDocs(decksQ).catch((err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/customDecks`)),
        getDocs(logsQ).catch((err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/studyLogs`)),
        getDocs(quizQ).catch((err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/quizHistory`)),
      ]);

      const cloudProgress: Record<string, VocabProgress> = {};
      progressSnap.forEach((docSnap) => {
        const data = docSnap.data();
        cloudProgress[docSnap.id] = {
          wordId: docSnap.id,
          word: String(data.word ?? ''),
          topic: String(data.topic ?? 'Education'),
          cefr: (data.cefr as CefrLevel) ?? 'B1',
          status: data.status === 'mastered' || data.status === 'learning' ? data.status : 'new',
          easeFactor: Number(data.easeFactor ?? 2.5),
          intervalDays: Number(data.intervalDays ?? 0),
          repetitions: Number(data.repetitions ?? 0),
          lapses: Number(data.lapses ?? 0),
          nextReviewAt: String(data.nextReviewAt ?? new Date().toISOString()),
          lastReviewedAt: String(data.lastReviewedAt ?? ''),
          correctCount: Number(data.correctCount ?? 0),
          incorrectCount: Number(data.incorrectCount ?? 0),
          isFavorite: Boolean(data.isFavorite),
          note: String(data.note ?? ''),
        };
      });

      const cloudCustomWords: VocabWord[] = [];
      customWordsSnap.forEach((docSnap) => {
        const d = docSnap.data();
        cloudCustomWords.push({
          id: docSnap.id,
          word: String(d.word ?? ''),
          ipa: String(d.ipa ?? ''),
          partOfSpeech: String(d.partOfSpeech ?? 'noun'),
          meaningVi: String(d.meaningVi ?? ''),
          definitionEn: String(d.definitionEn ?? ''),
          topic: String(d.topic ?? 'Education'),
          cefr: (d.cefr as CefrLevel) ?? 'B1',
          deckId: String(d.deckId ?? ''),
          exampleEn: String(d.exampleEn ?? ''),
          exampleVi: String(d.exampleVi ?? ''),
          synonyms: Array.isArray(d.synonyms) ? d.synonyms.map(String) : [],
          antonyms: Array.isArray(d.antonyms) ? d.antonyms.map(String) : [],
          collocations: Array.isArray(d.collocations) ? d.collocations.map(String) : [],
          wordFamily: Array.isArray(d.wordFamily) ? d.wordFamily.map(String) : [],
          note: String(d.note ?? ''),
          isFavorite: Boolean(d.isFavorite),
          isCustom: true,
        });
      });

      const cloudDecks: CustomDeck[] = [];
      decksSnap.forEach((docSnap) => {
        const d = docSnap.data();
        cloudDecks.push({
          id: docSnap.id,
          name: String(d.name ?? ''),
          description: String(d.description ?? ''),
          color: String(d.color ?? '#F6D878'),
        });
      });

      const cloudLogs: Record<string, StudyLog> = {};
      logsSnap.forEach((docSnap) => {
        const d = docSnap.data();
        cloudLogs[docSnap.id] = {
          date: String(d.date ?? docSnap.id),
          wordsLearned: Number(d.wordsLearned ?? 0),
          wordsReviewed: Number(d.wordsReviewed ?? 0),
          correctAnswers: Number(d.correctAnswers ?? 0),
          totalAnswers: Number(d.totalAnswers ?? 0),
          minutesStudied: Number(d.minutesStudied ?? 0),
        };
      });

      const cloudQuizHistory: QuizHistoryEntry[] = [];
      quizSnap.forEach((docSnap) => {
        const d = docSnap.data();
        cloudQuizHistory.push({
          id: docSnap.id,
          mode: String(d.mode ?? 'Quiz'),
          topic: String(d.topic ?? 'Mixed'),
          score: Number(d.score ?? 0),
          total: Number(d.total ?? 1),
          accuracy: Number(d.accuracy ?? 0),
          createdAt: d.createdAt?.toDate ? d.createdAt.toDate().toISOString() : new Date().toISOString(),
        });
      });

      // If brand new cloud account, seed initial local progress cleanly (<= 15 docs)
      const isFreshCloudAccount = !userSnap.exists();
      if (isFreshCloudAccount) {
        const localProgressEntries = Object.values(currentLocal.progressMap).slice(0, 12);
        await Promise.all(
          localProgressEntries.map((p) => {
            const safeWordId = sanitizeId(p.wordId);
            return setDoc(doc(db, `users/${uid}/vocabProgress`, safeWordId), {
              userId: uid,
              wordId: safeWordId,
              word: clampStr(p.word, 120) || 'word',
              topic: clampStr(p.topic, 60) || 'Education',
              cefr: p.cefr,
              status: p.status,
              easeFactor: p.easeFactor,
              intervalDays: Math.round(p.intervalDays),
              repetitions: Math.round(p.repetitions),
              lapses: Math.round(p.lapses),
              nextReviewAt: clampStr(p.nextReviewAt, 40),
              lastReviewedAt: clampStr(p.lastReviewedAt, 40),
              correctCount: Math.round(p.correctCount),
              incorrectCount: Math.round(p.incorrectCount),
              isFavorite: Boolean(p.isFavorite),
              note: clampStr(p.note, 1000),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          })
        );
        await Promise.all(
          currentLocal.customDecks.slice(0, 5).map((deck) => {
            const safeDeckId = sanitizeId(deck.id);
            return setDoc(doc(db, `users/${uid}/customDecks`, safeDeckId), {
              userId: uid,
              name: clampStr(deck.name, 80) || 'Bộ từ của tôi',
              description: clampStr(deck.description, 300),
              color: clampStr(deck.color, 30) || '#F6D878',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          })
        );
        await Promise.all(
          Object.values(currentLocal.studyLogs).slice(-7).map((log) =>
            setDoc(doc(db, `users/${uid}/studyLogs`, log.date), {
              userId: uid,
              date: log.date,
              wordsLearned: Math.round(log.wordsLearned),
              wordsReviewed: Math.round(log.wordsReviewed),
              correctAnswers: Math.round(log.correctAnswers),
              totalAnswers: Math.round(log.totalAnswers),
              minutesStudied: Math.round(log.minutesStudied),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            })
          )
        );
      }

      setWorkspace((prev) => ({
        ...prev,
        profile: cloudProfile,
        progressMap: isFreshCloudAccount ? prev.progressMap : cloudProgress,
        customWords: isFreshCloudAccount ? prev.customWords : cloudCustomWords,
        customDecks: isFreshCloudAccount ? prev.customDecks : cloudDecks,
        studyLogs: isFreshCloudAccount ? prev.studyLogs : cloudLogs,
        quizHistory: isFreshCloudAccount ? prev.quizHistory : cloudQuizHistory,
      }));
    } catch (error) {
      setSyncError(error instanceof Error ? error.message : 'Lỗi đồng bộ dữ liệu.');
    } finally {
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        await hydrateFromCloud(firebaseUser, loadLocalWorkspace());
      }
    });
    return unsubscribe;
  }, [hydrateFromCloud]);

  const signInWithGoogle = useCallback(async (loginHint?: string) => {
    setSyncError(null);
    const provider = new GoogleAuthProvider();
    const params: Record<string, string> = { prompt: 'select_account' };
    if (loginHint && loginHint.trim()) {
      params.login_hint = loginHint.trim();
    }
    provider.setCustomParameters(params);
    await signInWithPopup(auth, provider);
  }, []);

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth);
    setWorkspace((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        uid: 'guest',
      },
    }));
  }, []);

  const syncUserProfilePatch = useCallback(
    async (nextProfile: UserProfile) => {
      if (!user) return;
      const uid = user.uid;
      const ref = doc(db, 'users', uid);
      try {
        await updateDoc(ref, {
          displayName: clampStr(nextProfile.displayName, 80) || 'Học viên TOLINE.VOCAB',
          photoURL: clampStr(nextProfile.photoURL || DEFAULT_AVATAR, 500),
          dailyGoal: Math.min(100, Math.max(5, Math.round(nextProfile.dailyGoal))),
          theme: nextProfile.theme,
          preferredAccent: nextProfile.preferredAccent,
          streakCount: Math.max(0, Math.round(nextProfile.streakCount)),
          bestStreak: Math.max(0, Math.round(nextProfile.bestStreak)),
          lastStudyDate: clampStr(nextProfile.lastStudyDate, 20),
          totalXP: Math.max(0, Math.round(nextProfile.totalXP)),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }
    },
    [user]
  );

  const syncProgressDoc = useCallback(
    async (progress: VocabProgress, isNewDoc: boolean) => {
      if (!user) return;
      const uid = user.uid;
      const safeWordId = sanitizeId(progress.wordId);
      const ref = doc(db, `users/${uid}/vocabProgress`, safeWordId);
      try {
        if (isNewDoc) {
          await setDoc(ref, {
            userId: uid,
            wordId: safeWordId,
            word: clampStr(progress.word, 120) || 'word',
            topic: clampStr(progress.topic, 60) || 'Education',
            cefr: progress.cefr,
            status: progress.status,
            easeFactor: Number(progress.easeFactor.toFixed(2)),
            intervalDays: Math.max(0, Math.round(progress.intervalDays)),
            repetitions: Math.max(0, Math.round(progress.repetitions)),
            lapses: Math.max(0, Math.round(progress.lapses)),
            nextReviewAt: clampStr(progress.nextReviewAt, 40),
            lastReviewedAt: clampStr(progress.lastReviewedAt, 40),
            correctCount: Math.max(0, Math.round(progress.correctCount)),
            incorrectCount: Math.max(0, Math.round(progress.incorrectCount)),
            isFavorite: Boolean(progress.isFavorite),
            note: clampStr(progress.note, 1000),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(ref, {
            status: progress.status,
            easeFactor: Number(progress.easeFactor.toFixed(2)),
            intervalDays: Math.max(0, Math.round(progress.intervalDays)),
            repetitions: Math.max(0, Math.round(progress.repetitions)),
            lapses: Math.max(0, Math.round(progress.lapses)),
            nextReviewAt: clampStr(progress.nextReviewAt, 40),
            lastReviewedAt: clampStr(progress.lastReviewedAt, 40),
            correctCount: Math.max(0, Math.round(progress.correctCount)),
            incorrectCount: Math.max(0, Math.round(progress.incorrectCount)),
            isFavorite: Boolean(progress.isFavorite),
            note: clampStr(progress.note, 1000),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        // Fallback to setDoc if doc didn't exist in cloud yet
        try {
          await setDoc(ref, {
            userId: uid,
            wordId: safeWordId,
            word: clampStr(progress.word, 120) || 'word',
            topic: clampStr(progress.topic, 60) || 'Education',
            cefr: progress.cefr,
            status: progress.status,
            easeFactor: Number(progress.easeFactor.toFixed(2)),
            intervalDays: Math.max(0, Math.round(progress.intervalDays)),
            repetitions: Math.max(0, Math.round(progress.repetitions)),
            lapses: Math.max(0, Math.round(progress.lapses)),
            nextReviewAt: clampStr(progress.nextReviewAt, 40),
            lastReviewedAt: clampStr(progress.lastReviewedAt, 40),
            correctCount: Math.max(0, Math.round(progress.correctCount)),
            incorrectCount: Math.max(0, Math.round(progress.incorrectCount)),
            isFavorite: Boolean(progress.isFavorite),
            note: clampStr(progress.note, 1000),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (nestedErr) {
          handleFirestoreError(nestedErr, OperationType.WRITE, `users/${uid}/vocabProgress/${safeWordId}`);
        }
      }
    },
    [user]
  );

  const syncStudyLogDoc = useCallback(
    async (log: StudyLog, existedBefore: boolean) => {
      if (!user) return;
      const uid = user.uid;
      const ref = doc(db, `users/${uid}/studyLogs`, log.date);
      try {
        if (!existedBefore) {
          await setDoc(ref, {
            userId: uid,
            date: log.date,
            wordsLearned: Math.round(log.wordsLearned),
            wordsReviewed: Math.round(log.wordsReviewed),
            correctAnswers: Math.round(log.correctAnswers),
            totalAnswers: Math.round(log.totalAnswers),
            minutesStudied: Math.round(log.minutesStudied),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(ref, {
            wordsLearned: Math.round(log.wordsLearned),
            wordsReviewed: Math.round(log.wordsReviewed),
            correctAnswers: Math.round(log.correctAnswers),
            totalAnswers: Math.round(log.totalAnswers),
            minutesStudied: Math.round(log.minutesStudied),
            updatedAt: serverTimestamp(),
          });
        }
      } catch {
        try {
          await setDoc(ref, {
            userId: uid,
            date: log.date,
            wordsLearned: Math.round(log.wordsLearned),
            wordsReviewed: Math.round(log.wordsReviewed),
            correctAnswers: Math.round(log.correctAnswers),
            totalAnswers: Math.round(log.totalAnswers),
            minutesStudied: Math.round(log.minutesStudied),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${uid}/studyLogs/${log.date}`);
        }
      }
    },
    [user]
  );

  const updateProfileSettings = useCallback(
    async (patch: Partial<Pick<UserProfile, 'displayName' | 'dailyGoal' | 'theme' | 'preferredAccent'>>) => {
      let updatedProfile!: UserProfile;
      setWorkspace((prev) => {
        updatedProfile = {
          ...prev.profile,
          ...patch,
          displayName: patch.displayName !== undefined ? clampStr(patch.displayName, 80) || prev.profile.displayName : prev.profile.displayName,
          dailyGoal: patch.dailyGoal !== undefined ? Math.min(100, Math.max(5, Math.round(patch.dailyGoal))) : prev.profile.dailyGoal,
        };
        return { ...prev, profile: updatedProfile };
      });
      await syncUserProfilePatch(updatedProfile);
    },
    [syncUserProfilePatch]
  );

  const recordWordReview = useCallback(
    async (word: VocabWord, rating: ReviewRating) => {
      const todayKey = getTodayDateKey();
      const existingProgress = workspace.progressMap[word.id];
      const wasNew = !existingProgress || existingProgress.status === 'new';
      const { next, isCorrect, intervalLabel } = calculateNextReview(existingProgress, word, rating);

      const prevLog = workspace.studyLogs[todayKey];
      const nextLog: StudyLog = {
        date: todayKey,
        wordsLearned: (prevLog?.wordsLearned ?? 0) + (wasNew ? 1 : 0),
        wordsReviewed: (prevLog?.wordsReviewed ?? 0) + 1,
        correctAnswers: (prevLog?.correctAnswers ?? 0) + (isCorrect ? 1 : 0),
        totalAnswers: (prevLog?.totalAnswers ?? 0) + 1,
        minutesStudied: Math.min(1440, (prevLog?.minutesStudied ?? 0) + 1),
      };

      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayKey = getTodayDateKey(yesterday);
      let nextStreak = workspace.profile.streakCount;
      if (workspace.profile.lastStudyDate !== todayKey) {
        nextStreak = workspace.profile.lastStudyDate === yesterdayKey ? nextStreak + 1 : 1;
      } else if (nextStreak === 0) {
        nextStreak = 1;
      }

      const nextProfile: UserProfile = {
        ...workspace.profile,
        streakCount: nextStreak,
        bestStreak: Math.max(workspace.profile.bestStreak, nextStreak),
        lastStudyDate: todayKey,
        totalXP: workspace.profile.totalXP + (isCorrect ? 10 : 3),
      };

      setWorkspace((prev) => ({
        ...prev,
        profile: nextProfile,
        progressMap: { ...prev.progressMap, [word.id]: next },
        studyLogs: { ...prev.studyLogs, [todayKey]: nextLog },
      }));

      await Promise.all([
        syncProgressDoc(next, !existingProgress),
        syncStudyLogDoc(nextLog, Boolean(prevLog)),
        syncUserProfilePatch(nextProfile),
      ]);

      return { intervalLabel, isCorrect };
    },
    [workspace, syncProgressDoc, syncStudyLogDoc, syncUserProfilePatch]
  );

  const toggleFavorite = useCallback(
    async (word: VocabWord) => {
      const existing = workspace.progressMap[word.id];
      const nextFav = !(existing?.isFavorite ?? word.isFavorite ?? false);
      const nextProgress: VocabProgress = existing
        ? { ...existing, isFavorite: nextFav }
        : {
            wordId: word.id,
            word: word.word,
            topic: word.topic,
            cefr: word.cefr,
            status: 'new',
            easeFactor: 2.5,
            intervalDays: 0,
            repetitions: 0,
            lapses: 0,
            nextReviewAt: new Date().toISOString(),
            lastReviewedAt: '',
            correctCount: 0,
            incorrectCount: 0,
            isFavorite: nextFav,
            note: word.note ?? '',
          };

      setWorkspace((prev) => ({
        ...prev,
        progressMap: { ...prev.progressMap, [word.id]: nextProgress },
        customWords: prev.customWords.map((cw) =>
          cw.id === word.id ? { ...cw, isFavorite: nextFav } : cw
        ),
      }));

      await syncProgressDoc(nextProgress, !existing);
      if (user && word.isCustom) {
        const safeId = sanitizeId(word.id);
        await updateDoc(doc(db, `users/${user.uid}/customWords`, safeId), {
          isFavorite: nextFav,
          updatedAt: serverTimestamp(),
        }).catch((err) => handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/customWords/${safeId}`));
      }
    },
    [workspace.progressMap, user, syncProgressDoc]
  );

  const updateWordNote = useCallback(
    async (word: VocabWord, note: string) => {
      const cleanNote = clampStr(note, 1000);
      const existing = workspace.progressMap[word.id];
      const nextProgress: VocabProgress = existing
        ? { ...existing, note: cleanNote }
        : {
            wordId: word.id,
            word: word.word,
            topic: word.topic,
            cefr: word.cefr,
            status: 'new',
            easeFactor: 2.5,
            intervalDays: 0,
            repetitions: 0,
            lapses: 0,
            nextReviewAt: new Date().toISOString(),
            lastReviewedAt: '',
            correctCount: 0,
            incorrectCount: 0,
            isFavorite: Boolean(word.isFavorite),
            note: cleanNote,
          };

      setWorkspace((prev) => ({
        ...prev,
        progressMap: { ...prev.progressMap, [word.id]: nextProgress },
        customWords: prev.customWords.map((cw) =>
          cw.id === word.id ? { ...cw, note: cleanNote } : cw
        ),
      }));

      await syncProgressDoc(nextProgress, !existing);
      if (user && word.isCustom) {
        const safeId = sanitizeId(word.id);
        await updateDoc(doc(db, `users/${user.uid}/customWords`, safeId), {
          note: cleanNote,
          updatedAt: serverTimestamp(),
        }).catch((err) => handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/customWords/${safeId}`));
      }
    },
    [workspace.progressMap, user, syncProgressDoc]
  );

  const addCustomWord = useCallback(
    async (input: Omit<VocabWord, 'id' | 'isCustom'>): Promise<VocabWord> => {
      const id = sanitizeId(`cw_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
      const newWord: VocabWord = {
        ...input,
        id,
        word: clampStr(input.word, 120),
        ipa: clampStr(input.ipa, 120),
        partOfSpeech: clampStr(input.partOfSpeech, 40) || 'noun',
        meaningVi: clampStr(input.meaningVi, 300),
        definitionEn: clampStr(input.definitionEn, 600),
        topic: clampStr(input.topic, 60) || 'Education',
        cefr: input.cefr || 'B1',
        deckId: clampStr(input.deckId, 128),
        exampleEn: clampStr(input.exampleEn, 500),
        exampleVi: clampStr(input.exampleVi, 500),
        synonyms: clampArray(input.synonyms),
        antonyms: clampArray(input.antonyms),
        collocations: clampArray(input.collocations),
        wordFamily: clampArray(input.wordFamily),
        note: clampStr(input.note, 1000),
        isFavorite: Boolean(input.isFavorite),
        isCustom: true,
      };

      setWorkspace((prev) => ({
        ...prev,
        customWords: [newWord, ...prev.customWords],
      }));

      if (user) {
        const uid = user.uid;
        await setDoc(doc(db, `users/${uid}/customWords`, id), {
          userId: uid,
          word: newWord.word,
          ipa: newWord.ipa,
          partOfSpeech: newWord.partOfSpeech,
          meaningVi: newWord.meaningVi,
          definitionEn: newWord.definitionEn,
          topic: newWord.topic,
          cefr: newWord.cefr,
          deckId: newWord.deckId ?? '',
          exampleEn: newWord.exampleEn,
          exampleVi: newWord.exampleVi,
          synonyms: newWord.synonyms,
          antonyms: newWord.antonyms,
          collocations: newWord.collocations,
          wordFamily: newWord.wordFamily,
          note: newWord.note ?? '',
          isFavorite: Boolean(newWord.isFavorite),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch((err) => handleFirestoreError(err, OperationType.CREATE, `users/${uid}/customWords/${id}`));
      }

      return newWord;
    },
    [user]
  );

  const updateCustomWord = useCallback(
    async (wordId: string, patch: Partial<VocabWord>) => {
      let updated: VocabWord | undefined;
      setWorkspace((prev) => ({
        ...prev,
        customWords: prev.customWords.map((w) => {
          if (w.id !== wordId) return w;
          updated = {
            ...w,
            ...patch,
            word: patch.word !== undefined ? clampStr(patch.word, 120) : w.word,
            ipa: patch.ipa !== undefined ? clampStr(patch.ipa, 120) : w.ipa,
            partOfSpeech: patch.partOfSpeech !== undefined ? clampStr(patch.partOfSpeech, 40) : w.partOfSpeech,
            meaningVi: patch.meaningVi !== undefined ? clampStr(patch.meaningVi, 300) : w.meaningVi,
            definitionEn: patch.definitionEn !== undefined ? clampStr(patch.definitionEn, 600) : w.definitionEn,
            topic: patch.topic !== undefined ? clampStr(patch.topic, 60) : w.topic,
            exampleEn: patch.exampleEn !== undefined ? clampStr(patch.exampleEn, 500) : w.exampleEn,
            exampleVi: patch.exampleVi !== undefined ? clampStr(patch.exampleVi, 500) : w.exampleVi,
            synonyms: patch.synonyms !== undefined ? clampArray(patch.synonyms) : w.synonyms,
            antonyms: patch.antonyms !== undefined ? clampArray(patch.antonyms) : w.antonyms,
            collocations: patch.collocations !== undefined ? clampArray(patch.collocations) : w.collocations,
            wordFamily: patch.wordFamily !== undefined ? clampArray(patch.wordFamily) : w.wordFamily,
            note: patch.note !== undefined ? clampStr(patch.note, 1000) : w.note,
          };
          return updated;
        }),
      }));

      if (user && updated) {
        const uid = user.uid;
        const safeId = sanitizeId(wordId);
        await updateDoc(doc(db, `users/${uid}/customWords`, safeId), {
          word: updated.word,
          ipa: updated.ipa,
          partOfSpeech: updated.partOfSpeech,
          meaningVi: updated.meaningVi,
          definitionEn: updated.definitionEn,
          topic: updated.topic,
          cefr: updated.cefr,
          deckId: updated.deckId ?? '',
          exampleEn: updated.exampleEn,
          exampleVi: updated.exampleVi,
          synonyms: updated.synonyms,
          antonyms: updated.antonyms,
          collocations: updated.collocations,
          wordFamily: updated.wordFamily,
          note: updated.note ?? '',
          isFavorite: Boolean(updated.isFavorite),
          updatedAt: serverTimestamp(),
        }).catch((err) => handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/customWords/${safeId}`));
      }
    },
    [user]
  );

  const deleteCustomWord = useCallback(
    async (wordId: string) => {
      setWorkspace((prev) => ({
        ...prev,
        customWords: prev.customWords.filter((w) => w.id !== wordId),
      }));
      if (user) {
        const safeId = sanitizeId(wordId);
        await deleteDoc(doc(db, `users/${user.uid}/customWords`, safeId)).catch((err) =>
          handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/customWords/${safeId}`)
        );
      }
    },
    [user]
  );

  const importCustomWords = useCallback(
    async (items: Array<Omit<VocabWord, 'id' | 'isCustom'>>): Promise<number> => {
      const createdList: VocabWord[] = [];
      for (const item of items.slice(0, 100)) {
        if (!item.word?.trim() || !item.meaningVi?.trim()) continue;
        const created = await addCustomWord(item);
        createdList.push(created);
      }
      return createdList.length;
    },
    [addCustomWord]
  );

  const createCustomDeck = useCallback(
    async (name: string, description: string, color: string): Promise<CustomDeck> => {
      const id = sanitizeId(`deck_${Date.now()}`);
      const deck: CustomDeck = {
        id,
        name: clampStr(name, 80) || 'Bộ từ mới',
        description: clampStr(description, 300),
        color: clampStr(color, 30) || '#F6D878',
        createdAt: new Date().toISOString(),
      };
      setWorkspace((prev) => ({
        ...prev,
        customDecks: [deck, ...prev.customDecks],
      }));
      if (user) {
        const uid = user.uid;
        await setDoc(doc(db, `users/${uid}/customDecks`, id), {
          userId: uid,
          name: deck.name,
          description: deck.description,
          color: deck.color,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch((err) => handleFirestoreError(err, OperationType.CREATE, `users/${uid}/customDecks/${id}`));
      }
      return deck;
    },
    [user]
  );

  const deleteCustomDeck = useCallback(
    async (deckId: string) => {
      setWorkspace((prev) => ({
        ...prev,
        customDecks: prev.customDecks.filter((d) => d.id !== deckId),
      }));
      if (user) {
        const safeId = sanitizeId(deckId);
        await deleteDoc(doc(db, `users/${user.uid}/customDecks`, safeId)).catch((err) =>
          handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/customDecks/${safeId}`)
        );
      }
    },
    [user]
  );

  const recordQuizResult = useCallback(
    async (mode: string, topic: string, score: number, total: number) => {
      const safeTotal = Math.max(1, Math.min(200, Math.round(total)));
      const safeScore = Math.max(0, Math.min(safeTotal, Math.round(score)));
      const accuracy = Math.round((safeScore / safeTotal) * 100);
      const id = sanitizeId(`quiz_${Date.now()}`);
      const entry: QuizHistoryEntry = {
        id,
        mode: clampStr(mode, 40) || 'Quiz',
        topic: clampStr(topic, 60) || 'Mixed',
        score: safeScore,
        total: safeTotal,
        accuracy,
        createdAt: new Date().toISOString(),
      };

      const todayKey = getTodayDateKey();
      const prevLog = workspace.studyLogs[todayKey];
      const nextLog: StudyLog = {
        date: todayKey,
        wordsLearned: prevLog?.wordsLearned ?? 0,
        wordsReviewed: (prevLog?.wordsReviewed ?? 0) + safeTotal,
        correctAnswers: (prevLog?.correctAnswers ?? 0) + safeScore,
        totalAnswers: (prevLog?.totalAnswers ?? 0) + safeTotal,
        minutesStudied: Math.min(1440, (prevLog?.minutesStudied ?? 0) + 2),
      };

      const nextProfile: UserProfile = {
        ...workspace.profile,
        totalXP: workspace.profile.totalXP + safeScore * 5,
        lastStudyDate: todayKey,
      };

      setWorkspace((prev) => ({
        ...prev,
        profile: nextProfile,
        quizHistory: [entry, ...prev.quizHistory].slice(0, 50),
        studyLogs: { ...prev.studyLogs, [todayKey]: nextLog },
      }));

      if (user) {
        const uid = user.uid;
        await Promise.all([
          setDoc(doc(db, `users/${uid}/quizHistory`, id), {
            userId: uid,
            mode: entry.mode,
            topic: entry.topic,
            score: entry.score,
            total: entry.total,
            accuracy: entry.accuracy,
            createdAt: serverTimestamp(),
          }).catch((err) => handleFirestoreError(err, OperationType.CREATE, `users/${uid}/quizHistory/${id}`)),
          syncStudyLogDoc(nextLog, Boolean(prevLog)),
          syncUserProfilePatch(nextProfile),
        ]);
      }
    },
    [workspace.studyLogs, workspace.profile, user, syncStudyLogDoc, syncUserProfilePatch]
  );

  const allWords = useMemo(() => {
    const merged = [...workspace.customWords, ...SAMPLE_VOCAB];
    return merged.map((w) => {
      const p = workspace.progressMap[w.id];
      return {
        ...w,
        isFavorite: p ? p.isFavorite : Boolean(w.isFavorite),
        note: p?.note || w.note || '',
      };
    });
  }, [workspace.customWords, workspace.progressMap]);

  const dueReviewWords = useMemo(() => {
    const now = Date.now();
    const dueIds = new Set(
      Object.values(workspace.progressMap)
        .filter((p) => isDueForReview(p, now))
        .sort((a, b) => a.intervalDays - b.intervalDays || b.lapses - a.lapses)
        .map((p) => p.wordId)
    );
    return allWords.filter((w) => dueIds.has(w.id));
  }, [allWords, workspace.progressMap]);

  const todayKey = getTodayDateKey();
  const todayLog = workspace.studyLogs[todayKey] ?? {
    date: todayKey,
    wordsLearned: 0,
    wordsReviewed: 0,
    correctAnswers: 0,
    totalAnswers: 0,
    minutesStudied: 0,
  };

  const statsSummary = useMemo(() => {
    const progresses = Object.values(workspace.progressMap);
    const learnedCount = progresses.filter((p) => p.status !== 'new').length;
    const masteredCount = progresses.filter((p) => p.status === 'mastered').length;
    const dueCount = dueReviewWords.length;
    const favoriteCount = allWords.filter((w) => w.isFavorite).length;
    const totalCorrect = progresses.reduce((acc, p) => acc + p.correctCount, 0);
    const totalIncorrect = progresses.reduce((acc, p) => acc + p.incorrectCount, 0);
    const totalAttempts = totalCorrect + totalIncorrect;
    const overallAccuracy = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;

    return {
      learnedCount,
      masteredCount,
      dueCount,
      favoriteCount,
      overallAccuracy,
    };
  }, [workspace.progressMap, dueReviewWords.length, allWords]);

  const value: VocabyContextValue = {
    user,
    authReady,
    syncing,
    syncError,
    profile: workspace.profile,
    allWords,
    customWords: workspace.customWords,
    customDecks: workspace.customDecks,
    progressMap: workspace.progressMap,
    studyLogs: workspace.studyLogs,
    quizHistory: workspace.quizHistory,
    dueReviewWords,
    todayLog,
    statsSummary,
    signInWithGoogle,
    signOut,
    updateProfileSettings,
    recordWordReview,
    toggleFavorite,
    updateWordNote,
    addCustomWord,
    updateCustomWord,
    deleteCustomWord,
    importCustomWords,
    createCustomDeck,
    deleteCustomDeck,
    recordQuizResult,
  };

  return <VocabyContext.Provider value={value}>{children}</VocabyContext.Provider>;
};

export function useVocaby(): VocabyContextValue {
  const ctx = useContext(VocabyContext);
  if (!ctx) throw new Error('useVocaby must be used inside VocabyProvider');
  return ctx;
}
