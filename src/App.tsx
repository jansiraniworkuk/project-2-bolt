import React, { useState, useEffect } from 'react';
import { QuestionCard } from './components/QuestionCard';
import { HomePage } from './components/HomePage';
import { RevisionTest } from './components/RevisionTest';
import { chapters } from './data/chapters';
import { GraduationCap, Home, HelpCircle } from 'lucide-react';
import { FAQ } from './components/FAQ';
import { storage } from './lib/storage';
import { generateRevisionTest } from './lib/revisionTestGenerator';
import { ChapterProgress, RevisionTest as RevisionTestType } from './types';
import { settings } from './config/settings';

function App() {
  const [currentChapterIndex, setCurrentChapterIndex] = useState<number | null>(null);
  const [chapterProgress, setChapterProgress] = useState<Record<number, ChapterProgress>>({});
  const [showFAQ, setShowFAQ] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentRevisionTest, setCurrentRevisionTest] = useState<RevisionTestType | null>(null);
  const [pendingRevisionTest, setPendingRevisionTest] = useState<RevisionTestType | null>(null);
  const [testedChapters, setTestedChapters] = useState<Set<number>>(new Set());

  // Initialize progress and tested chapters
  useEffect(() => {
    const initializeProgress = async () => {
      try {
        setLoading(true);
        setError(null);
        const [savedProgress, savedTestedChapters] = await Promise.all([
          storage.getProgress(),
          storage.getTestedChapters()
        ]);
        setChapterProgress(savedProgress);
        setTestedChapters(new Set(savedTestedChapters));
      } catch (error: any) {
        console.error('Error initializing:', error);
        setError('Failed to initialize. Please try refreshing the page.');
      } finally {
        setLoading(false);
      }
    };

    initializeProgress();
  }, []);

  // Save progress whenever it changes
  useEffect(() => {
    if (Object.keys(chapterProgress).length > 0) {
      storage.saveProgress(chapterProgress).catch(error => {
        console.error('Error saving progress:', error);
      });
    }
  }, [chapterProgress]);

  // Save tested chapters whenever they change
  useEffect(() => {
    storage.saveTestedChapters(Array.from(testedChapters)).catch(error => {
      console.error('Error saving tested chapters:', error);
    });
  }, [testedChapters]);

  // Check for revision test trigger
  useEffect(() => {
    if (!currentRevisionTest && !pendingRevisionTest) {
      const revisionChapters = Object.entries(chapterProgress)
        .filter(([_, progress]) => progress.status === 'in_revision')
        .map(([id]) => parseInt(id))
        .sort((a, b) => a - b);

      // Get untested revision chapters
      const untestedRevisionChapters = revisionChapters
        .filter(id => !testedChapters.has(id))
        .sort((a, b) => a - b);

      // Only trigger revision test if:
      // 1. We have enough untested chapters
      // 2. The chapters are consecutive (to ensure proper progression)
      // 3. We're not in the middle of a chapter
      if (untestedRevisionChapters.length >= settings.revision.minChaptersForTest &&
          currentChapterIndex === null) {
        const firstTwo = untestedRevisionChapters.slice(0, 2);
        // Check if the chapters are consecutive
        if (firstTwo[1] === firstTwo[0] + 1) {
          const test = generateRevisionTest(firstTwo);
          setPendingRevisionTest(test);
        }
      }
    }
  }, [chapterProgress, currentRevisionTest, pendingRevisionTest, testedChapters, currentChapterIndex]);

  const handleAnswer = (isCorrect: boolean, score: number) => {
    if (currentChapterIndex === null) return;
    
    const currentChapter = chapters[currentChapterIndex];
    const currentProgress = chapterProgress[currentChapter.id] || {
      chapterId: currentChapter.id,
      completed: 0,
      total: 0,
      score: 0,
      status: 'not_started',
      consecutiveHighScores: 0
    };

    const newProgress = {
      ...currentProgress,
      completed: currentProgress.completed + 1,
      total: currentProgress.total + 1,
      status: currentProgress.status === 'not_started' ? 'practice_inprogress' : currentProgress.status
    };

    if (score > 0) {
      newProgress.score = score;
      
      if (score >= 90) {
        newProgress.consecutiveHighScores = (currentProgress.consecutiveHighScores || 0) + 1;
        
        // Move to revision after exactly 3 consecutive high scores
        if (newProgress.consecutiveHighScores === 3) {
          newProgress.status = 'in_revision';
        }
      } else {
        newProgress.consecutiveHighScores = 0;
      }
    }

    setChapterProgress(prev => ({
      ...prev,
      [currentChapter.id]: newProgress,
    }));
  };

  const handleRevisionTestComplete = (results: { score: number; answers: Record<string, string> }) => {
    if (currentRevisionTest) {
      // Update progress for chapters in revision test
      const updatedProgress = { ...chapterProgress };
      currentRevisionTest.chapters.forEach(chapterId => {
        if (updatedProgress[chapterId]) {
          updatedProgress[chapterId] = {
            ...updatedProgress[chapterId],
            score: results.score
          };
        }
      });
      setChapterProgress(updatedProgress);

      // Mark chapters as tested
      const newTestedChapters = new Set(testedChapters);
      currentRevisionTest.chapters.forEach(chapterId => {
        newTestedChapters.add(chapterId);
      });
      setTestedChapters(newTestedChapters);

      // Find next chapter for practice that hasn't been completed
      const nextChapterIndex = chapters.findIndex(chapter => {
        const progress = chapterProgress[chapter.id];
        return !progress || progress.status !== 'in_revision';
      });

      if (nextChapterIndex !== -1) {
        setCurrentChapterIndex(nextChapterIndex);
      }
      
      // Clear the current revision test
      setCurrentRevisionTest(null);
      setPendingRevisionTest(null);
    }
  };

  const handleChapterComplete = () => {
    if (currentChapterIndex === null) return;

    // Get current chapter's progress
    const currentChapter = chapters[currentChapterIndex];
    const progress = chapterProgress[currentChapter.id];

    // Check if we have enough chapters in revision for a test
    const revisionChapters = Object.entries(chapterProgress)
      .filter(([_, p]) => p.status === 'in_revision')
      .map(([id]) => parseInt(id))
      .sort((a, b) => a - b);

    // Get untested revision chapters
    const untestedRevisionChapters = revisionChapters
      .filter(id => !testedChapters.has(id))
      .sort((a, b) => a - b);

    // Check if we have consecutive chapters ready for revision test
    const hasRevisionTest = untestedRevisionChapters.length >= 2 &&
      untestedRevisionChapters[1] === untestedRevisionChapters[0] + 1;

    if (hasRevisionTest) {
      // Generate and start revision test
      const chaptersForTest = untestedRevisionChapters.slice(0, 2);
      const test = generateRevisionTest(chaptersForTest);
      setCurrentRevisionTest(test);
      setPendingRevisionTest(null);
      setCurrentChapterIndex(null);
      return;
    }

    // If no revision test, find the next chapter that needs practice
    const nextChapterIndex = chapters.findIndex((chapter, index) => {
      if (index <= currentChapterIndex) return false;
      const progress = chapterProgress[chapter.id];
      return !progress || progress.status !== 'in_revision';
    });

    if (nextChapterIndex !== -1) {
      setCurrentChapterIndex(nextChapterIndex);
    } else {
      // If no more chapters need practice, return to home
      setCurrentChapterIndex(null);
    }
  };

  const handleHomeClick = () => {
    if (currentRevisionTest) {
      const confirmNavigation = window.confirm('Are you sure you want to leave the revision test? You can continue it later from the home page.');
      if (confirmNavigation) {
        setPendingRevisionTest(currentRevisionTest);
        setCurrentRevisionTest(null);
        setCurrentChapterIndex(null);
        return true;
      }
      return false;
    }
    setCurrentChapterIndex(null);
    return true;
  };

  const handleStartChapter = (index: number) => {
    // If there's a pending revision test and we're not explicitly continuing a chapter,
    // start the revision test instead
    if (pendingRevisionTest && currentChapterIndex === null) {
      setCurrentRevisionTest(pendingRevisionTest);
      setPendingRevisionTest(null);
    } else {
      setCurrentChapterIndex(index);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="text-center">
          <GraduationCap className="w-12 h-12 text-blue-500 mx-auto mb-4 animate-bounce" />
          <p className="text-gray-600">Loading your learning journey...</p>
          {error && (
            <p className="mt-2 text-red-600 text-sm">{error}</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <GraduationCap className="w-8 h-8 text-blue-500" />
              <h1 className="text-2xl font-bold text-gray-900">11+ Maths Practice</h1>
            </div>
            <div className="flex items-center space-x-4">
              {(currentChapterIndex !== null || currentRevisionTest) && (
                <button
                  onClick={handleHomeClick}
                  className="flex items-center space-x-2 text-gray-600 hover:text-gray-900"
                >
                  <Home className="w-5 h-5" />
                  <span>Home</span>
                </button>
              )}
              <button
                onClick={() => setShowFAQ(true)}
                className="flex items-center space-x-2 text-gray-600 hover:text-gray-900"
              >
                <HelpCircle className="w-5 h-5" />
                <span>FAQ</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {currentRevisionTest ? (
          <RevisionTest
            test={currentRevisionTest}
            onComplete={handleRevisionTestComplete}
          />
        ) : currentChapterIndex === null ? (
          <HomePage 
            chapters={chapters}
            progress={chapterProgress}
            onStartChapter={handleStartChapter}
            pendingRevisionChapters={Object.entries(chapterProgress)
              .filter(([_, progress]) => progress.status === 'in_revision')
              .map(([id]) => parseInt(id))}
            hasPendingRevisionTest={pendingRevisionTest !== null}
          />
        ) : (
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="mb-6">
              <h2 className="text-xl font-semibold">
                Chapter {chapters[currentChapterIndex].order}: {chapters[currentChapterIndex].title}
              </h2>
              <p className="text-gray-600">{chapters[currentChapterIndex].topic}</p>
            </div>
            <QuestionCard
              chapterId={chapters[currentChapterIndex].id}
              onAnswer={handleAnswer}
              progress={chapterProgress[chapters[currentChapterIndex].id]}
              onChapterComplete={handleChapterComplete}
            />
          </div>
        )}
      </main>

      {showFAQ && (
        <FAQ onClose={() => setShowFAQ(false)} />
      )}
    </div>
  );
}

export default App;