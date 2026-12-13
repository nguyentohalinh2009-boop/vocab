/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { WordDetailModal } from './components/WordDetailModal';
import { VocabyProvider } from './context/VocabyContext';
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
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [globalSearch, setGlobalSearch] = useState('');
  const [selectedWord, setSelectedWord] = useState<VocabWord | null>(null);
  const [aiInitialWord, setAiInitialWord] = useState<string>('');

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
