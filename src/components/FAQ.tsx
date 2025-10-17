import React from 'react';
import { HelpCircle, X, RefreshCw } from 'lucide-react';
import { storage } from '../lib/storage';

interface FAQProps {
  onClose: () => void;
}

export function FAQ({ onClose }: FAQProps) {
  const handleReset = async () => {
    if (window.confirm('Are you sure you want to reset all progress? This cannot be undone.')) {
      try {
        await storage.clear();
        window.location.reload(); // Reload the page to reset all state
      } catch (error) {
        console.error('Error resetting progress:', error);
        alert('Failed to reset progress. Please try again.');
      }
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center space-x-2">
            <HelpCircle className="w-6 h-6 text-blue-500" />
            <h2 className="text-2xl font-bold text-gray-900">Frequently Asked Questions</h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-500 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              How does it work?
            </h3>
            <p className="text-gray-600">
              We have covered all the Maths syllabus for 11+ exam in this practice application. 
              It will not show any learning videos but this application can be used for practicing 
              for 11+ exam.
            </p>
          </div>

          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              What is the learning journey here?
            </h3>
            <p className="text-gray-600">
              The learning journey has the order of chapters to practice. And the application will 
              post 10 questions to the students to practice starting from the first chapter. Once 
              the student got 3 consecutive high marks (90% or more) then the application will 
              consider that chapter for revision. When a student completes 2 new chapters and then 
              they will get revision questions from the previous chapters which are marked for revision.
            </p>
          </div>

          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              How does the progress bar work?
            </h3>
            <p className="text-gray-600">
              The progress bar considers all the chapters practice questions and revision tests to 
              complete. When a student completes all the chapters and revision tests successfully, 
              it considers that the practice is complete. As of now, this application doesn't track 
              the time to answer the question, which will be a feature added next.
            </p>
          </div>

          <div className="pt-4 border-t">
            <button
              onClick={handleReset}
              className="flex items-center space-x-2 text-red-600 hover:text-red-700 transition-colors"
            >
              <RefreshCw className="w-5 h-5" />
              <span>Reset All Progress</span>
            </button>
            <p className="mt-1 text-sm text-gray-500">
              This will reset all your progress and start fresh. This action cannot be undone.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}