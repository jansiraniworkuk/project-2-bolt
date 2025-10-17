import React, { useState } from 'react';
import { Search, BookOpen, Award, Trophy, BarChart, ChevronDown } from 'lucide-react';
import { Chapter, ChapterProgress } from '../types';

interface HomePageProps {
  chapters: Chapter[];
  progress: Record<number, ChapterProgress>;
  onStartChapter: (chapterIndex: number) => void;
  pendingRevisionChapters: number[];
  hasPendingRevisionTest: boolean;
}

export function HomePage({ 
  chapters, 
  progress, 
  onStartChapter, 
  pendingRevisionChapters,
  hasPendingRevisionTest 
}: HomePageProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedTopics, setExpandedTopics] = useState<Set<string>>(new Set());

  // Calculate overall progress
  const totalChapters = chapters.length;
  const chaptersInRevision = Object.values(progress).filter(p => p?.status === 'in_revision').length || 0;
  const chaptersInPractice = Object.values(progress).filter(p => p?.status === 'practice_inprogress').length || 0;
  
  const overallProgress = Math.round(
    ((chaptersInRevision * 1.0) + (chaptersInPractice * 0.5)) / totalChapters * 100
  );

  // Find the next chapter to practice
  const getNextChapter = () => {
    const orderedChapters = [...chapters].sort((a, b) => a.order - b.order);
    const nextChapter = orderedChapters.find(chapter => {
      const chapterProgress = progress[chapter.id];
      return (
        !chapterProgress ||
        chapterProgress.status === 'not_started' ||
        (chapterProgress.status === 'practice_inprogress' &&
         chapterProgress.consecutiveHighScores < 3)
      );
    });

    if (nextChapter) {
      const index = chapters.findIndex(c => c.id === nextChapter.id);
      return { chapter: nextChapter, index };
    }
    return null;
  };

  const nextChapterInfo = getNextChapter();

  // Group chapters by topic
  const topicGroups = chapters.reduce((acc, chapter) => {
    if (!acc[chapter.topic]) {
      acc[chapter.topic] = [];
    }
    acc[chapter.topic].push(chapter);
    return acc;
  }, {} as Record<string, Chapter[]>);

  // Filter topics based on search
  const filteredTopics = Object.entries(topicGroups)
    .filter(([topic, topicChapters]) => {
      if (!searchTerm.trim()) return true;
      
      const lowerSearchTerm = searchTerm.toLowerCase().trim();
      
      if (topic.toLowerCase().includes(lowerSearchTerm)) return true;
      
      return topicChapters.some(chapter => 
        chapter.title.toLowerCase().includes(lowerSearchTerm)
      );
    });

  const toggleTopic = (topic: string) => {
    setExpandedTopics(prev => {
      const newSet = new Set(prev);
      if (newSet.has(topic)) {
        newSet.delete(topic);
      } else {
        newSet.add(topic);
      }
      return newSet;
    });
  };

  // Helper function to get status badge styles
  const getStatusBadgeStyles = (chapterProgress?: ChapterProgress) => {
    if (!chapterProgress || chapterProgress.status === 'not_started') {
      return {
        bg: 'bg-gray-100',
        text: 'text-gray-800',
        icon: BookOpen,
        label: 'Not Started'
      };
    }

    switch (chapterProgress.status) {
      case 'in_revision':
        return {
          bg: 'bg-purple-100',
          text: 'text-purple-800',
          icon: Trophy,
          label: 'In Revision'
        };
      case 'practice_inprogress':
        return {
          bg: 'bg-blue-100',
          text: 'text-blue-800',
          icon: BarChart,
          label: 'In Practice'
        };
      default:
        return {
          bg: 'bg-gray-100',
          text: 'text-gray-800',
          icon: BookOpen,
          label: 'Not Started'
        };
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Progress Overview */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold text-gray-900">Your Progress</h2>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <Trophy className="w-5 h-5 text-purple-600" />
              <span className="text-sm text-purple-600">{chaptersInRevision}</span>
            </div>
            <div className="flex items-center space-x-2">
              <BarChart className="w-5 h-5 text-blue-600" />
              <span className="text-sm text-blue-600">{chaptersInPractice}</span>
            </div>
            <Award className="w-6 h-6 text-yellow-500" />
          </div>
        </div>
        <div className="h-4 bg-gray-100 rounded-full overflow-hidden">
          <div 
            className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-500"
            style={{ width: `${overallProgress}%` }}
          />
        </div>
        <div className="mt-2 flex justify-between text-sm text-gray-600">
          <div className="flex space-x-4">
            <span>{chaptersInRevision} in revision</span>
            <span>•</span>
            <span>{chaptersInPractice} in practice</span>
          </div>
          <span>{overallProgress}% complete</span>
        </div>

        {hasPendingRevisionTest ? (
          <button
            onClick={() => onStartChapter(-1)}
            className="mt-4 w-full flex items-center justify-center space-x-2 bg-purple-500 text-white py-3 px-4 rounded-lg hover:bg-purple-600 transition-colors"
          >
            <Trophy className="w-5 h-5" />
            <span>Continue Revision Test</span>
          </button>
        ) : nextChapterInfo && (
          <button
            onClick={() => onStartChapter(nextChapterInfo.index)}
            className="mt-4 w-full flex items-center justify-center space-x-2 bg-blue-500 text-white py-3 px-4 rounded-lg hover:bg-blue-600 transition-colors"
          >
            <span>Continue practice</span>
            <span className="text-sm opacity-75">
              ({nextChapterInfo.chapter.title})
            </span>
          </button>
        )}
      </div>

      {/* Search Bar */}
      <div className="relative mb-8">
        <input
          type="text"
          placeholder="Search topics or chapters..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full px-4 py-3 pl-12 rounded-lg border border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-colors"
        />
        <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
      </div>

      {/* Topics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredTopics.map(([topic, topicChapters]) => (
          <div 
            key={topic} 
            className="bg-white rounded-lg shadow-md overflow-hidden"
            style={{ height: 'min-content' }}
          >
            <button
              onClick={() => toggleTopic(topic)}
              className="w-full px-6 py-4 flex items-center justify-between bg-gradient-to-r from-gray-50 to-white hover:from-gray-100 hover:to-gray-50 transition-colors"
            >
              <span className="text-lg font-semibold text-gray-900">{topic}</span>
              <ChevronDown 
                className={`w-5 h-5 text-gray-400 transform transition-transform duration-200 ${
                  expandedTopics.has(topic) ? 'rotate-180' : ''
                }`} 
              />
            </button>
            
            <div 
              className={`transition-all duration-300 ease-in-out ${
                expandedTopics.has(topic) ? 'max-h-[2000px] opacity-100' : 'max-h-0 opacity-0'
              } overflow-hidden`}
              style={{ contain: 'content' }}
            >
              <div className="divide-y divide-gray-100">
                {topicChapters
                  .sort((a, b) => a.order - b.order)
                  .map((chapter) => {
                    const chapterProgress = progress[chapter.id];
                    const statusStyles = getStatusBadgeStyles(chapterProgress);
                    const IconComponent = statusStyles.icon;
                    
                    return (
                      <button
                        key={chapter.id}
                        onClick={() => {
                          const index = chapters.findIndex(c => c.id === chapter.id);
                          if (index !== -1) {
                            onStartChapter(index);
                          }
                        }}
                        className="w-full text-left px-6 py-4 hover:bg-gray-50 transition-colors flex items-center justify-between"
                      >
                        <div className="flex-grow">
                          <h4 className="font-medium text-gray-900">
                            {chapter.title}
                          </h4>
                          <div className="flex items-center mt-1">
                            <span className={`text-sm ${statusStyles.text} flex items-center`}>
                              <IconComponent className="w-4 h-4 mr-1" />
                              {statusStyles.label}
                            </span>
                            {chapterProgress?.score > 0 && (
                              <span className="text-sm text-gray-500 ml-2">
                                • Best: {Math.round(chapterProgress.score)}%
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}