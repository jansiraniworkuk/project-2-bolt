import React from 'react';
import { Chapter } from '../types';
import { BookOpen, CheckCircle } from 'lucide-react';

interface ChapterListProps {
  chapters: Chapter[];
  onSelectChapter: (chapter: Chapter) => void;
  progress: Record<number, number>;
}

export function ChapterList({ chapters, onSelectChapter, progress }: ChapterListProps) {
  // Group chapters by topic
  const chaptersByTopic = chapters.reduce((acc, chapter) => {
    if (!acc[chapter.topic]) {
      acc[chapter.topic] = [];
    }
    acc[chapter.topic].push(chapter);
    return acc;
  }, {} as Record<string, Chapter[]>);

  return (
    <div className="space-y-8">
      {Object.entries(chaptersByTopic).map(([topic, topicChapters]) => (
        <div key={topic} className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-xl font-bold text-gray-900 mb-4">{topic}</h3>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {topicChapters.map((chapter) => (
              <button
                key={chapter.id}
                onClick={() => onSelectChapter(chapter)}
                className="p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors flex items-center justify-between"
              >
                <div className="flex items-center space-x-3">
                  <BookOpen className="w-5 h-5 text-blue-500" />
                  <div className="text-left">
                    <h4 className="font-medium">{chapter.title}</h4>
                  </div>
                </div>
                {progress[chapter.id] === 100 && (
                  <CheckCircle className="w-5 h-5 text-green-500" />
                )}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}