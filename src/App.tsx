/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AuthGate } from './components/AuthGate';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { WordDetailModal } from './components/WordDetailModal';
import { useVocaby, VocabyProvider } from './context/VocabyContext';
import { AiAssistant } from './pages/AiAssistant';
import { Dashboard } from './pages/Dashboard';
import { Flashcards } from './pages/Flashcards';
import { MyVocabulary } from './pages/MyVocabulary';
import { PracticeQuiz } from './pages/PracticeQuiz';
import { SettingsAccount } from './pages/SettingsAccount';
import { Statistics } from './pages/Statistics';
import { TodaysReview } from './pages/TodaysReview';
import { VocabularyLibrary } from './pages/VocabularyLibrary';
import { AppTab, VocabWord } from './types/vocab';

function VocabyShell() {
  const { user, authReady } = useVocaby();
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [globalSearch, setGlobalSearch] = useState('');
  const [selectedWord, setSelectedWord] = useState<VocabWord | null>(null);
  const [aiInitialWord, setAiInitialWord] = useState<string>('');

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#FFFDF8] dark:bg-[#171411] text-[#2B2520] dark:text-[#F6F1E7] flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <span className="w-10 h-10 rounded-xl bg-[#F6D878] text-[#2B2520] font-display font-bold text-lg inline-flex items-center justify-center">
            T
          </span>
          <p className="text-sm text-[#6E655B] dark:text-[#A69B8E]">
            Đang tải không gian học TOLINE.VOCAB...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthGate />;
  }

  const handleAskAI = (wordText: string) => {
    setAiInitialWord(wordText);
    setActiveTab('ai-assistant');
  };

  return (
    <Layout
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      globalSearch={globalSearch}
      onGlobalSearchChange={setGlobalSearch}
    >
      {activeTab === 'dashboard' && (
        <Dashboard onNavigate={setActiveTab} onSelectWord={setSelectedWord} />
      )}
      {activeTab === 'vocabulary' && (
        <VocabularyLibrary
          globalSearch={globalSearch}
          onGlobalSearchChange={setGlobalSearch}
          onSelectWord={setSelectedWord}
        />
      )}
      {activeTab === 'flashcards' && <Flashcards />}
      {activeTab === 'practice' && <PracticeQuiz />}
      {activeTab === 'review' && <TodaysReview onSelectWord={setSelectedWord} />}
      {activeTab === 'my-vocab' && <MyVocabulary onSelectWord={setSelectedWord} />}
      {activeTab === 'statistics' && <Statistics onNavigate={setActiveTab} />}
      {activeTab === 'ai-assistant' && (
        <AiAssistant
          initialWord={aiInitialWord}
          onClearInitialWord={() => setAiInitialWord('')}
        />
      )}
      {activeTab === 'settings' && <SettingsAccount />}

      <WordDetailModal
        word={selectedWord}
        onClose={() => setSelectedWord(null)}
        onAskAI={handleAskAI}
      />
    </Layout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <VocabyProvider>
        <VocabyShell />
      </VocabyProvider>
    </ErrorBoundary>
  );
}
