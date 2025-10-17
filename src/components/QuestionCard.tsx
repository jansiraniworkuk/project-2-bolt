import React, { useState, useEffect } from 'react';
import { Question, ChapterProgress, QuestionAttempt, QuestionState } from '../types';
import { generateQuestionsForChapter } from '../lib/questionGenerator';
import { ArrowRight, Timer, CheckCircle, XCircle } from 'lucide-react';
import { storage } from '../lib/storage';

interface QuestionCardProps {
  chapterId: number;
  onAnswer: (isCorrect: boolean, score: number, attempt?: QuestionAttempt) => void;
  progress?: ChapterProgress;
  onChapterComplete?: () => void;
}

export function QuestionCard({ chapterId, onAnswer, progress, onChapterComplete }: QuestionCardProps) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [showExplanation, setShowExplanation] = useState(false);
  const [correctAnswers, setCorrectAnswers] = useState(0);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [testComplete, setTestComplete] = useState(false);

  useEffect(() => {
    const loadQuestions = () => {
      const newQuestions = generateQuestionsForChapter(chapterId);
      setQuestions(newQuestions);
      setCurrentQuestionIndex(0);
      setSelectedAnswer(null);
      setHasSubmitted(false);
      setShowExplanation(false);
      setCorrectAnswers(0);
      setStartTime(null);
      setTestComplete(false);
    };

    loadQuestions();
  }, [chapterId]);

  const currentQuestion = questions[currentQuestionIndex];

  const handleSubmit = () => {
    if (!selectedAnswer || hasSubmitted || !currentQuestion) return;

    const isCorrect = selectedAnswer === currentQuestion.correctAnswer;
    if (isCorrect) {
      setCorrectAnswers(prev => prev + 1);
    }

    setHasSubmitted(true);
    setShowExplanation(true);

    const isLastQuestion = currentQuestionIndex === questions.length - 1;
    if (isLastQuestion) {
      const score = ((correctAnswers + (isCorrect ? 1 : 0)) / questions.length) * 100;
      onAnswer(isCorrect, score);
    } else {
      onAnswer(isCorrect, 0);
    }
  };

  const handleNext = () => {
    if (currentQuestionIndex === questions.length - 1) {
      setTestComplete(true);
    } else {
      setCurrentQuestionIndex(prev => prev + 1);
      setSelectedAnswer(null);
      setHasSubmitted(false);
      setShowExplanation(false);
    }
  };

  if (!currentQuestion) {
    return (
      <div className="p-4 text-center">
        <p>Loading questions...</p>
      </div>
    );
  }

  if (testComplete) {
    const score = (correctAnswers / questions.length) * 100;
    const isHighScore = score >= 90;

    return (
      <div className="bg-white rounded-lg shadow-md p-6 max-w-2xl mx-auto">
        <h2 className="text-2xl font-bold text-center mb-6">Test Complete!</h2>
        <div className="text-center mb-8">
          <div className="text-4xl font-bold text-blue-600 mb-2">
            {Math.round(score)}%
          </div>
          <p className="text-gray-600">
            You got {correctAnswers} out of {questions.length} questions correct
          </p>
        </div>
        <div className="flex justify-center">
          <button
            onClick={onChapterComplete}
            className="px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
          >
            Continue practice
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6 max-w-2xl mx-auto">
      <div className="mb-4 flex justify-between items-center">
        <span className="text-sm text-gray-500">
          Question {currentQuestionIndex + 1} of {questions.length}
        </span>
        <span className={`text-sm px-2 py-1 rounded ${
          currentQuestion.difficulty === 'basic' ? 'bg-green-100 text-green-800' :
          currentQuestion.difficulty === 'intermediate' ? 'bg-yellow-100 text-yellow-800' :
          'bg-red-100 text-red-800'
        }`}>
          {currentQuestion.difficulty}
        </span>
      </div>

      <h3 className="text-lg font-medium mb-4">{currentQuestion.question}</h3>
      
      <div className="space-y-3">
        {currentQuestion.options.map((option, index) => {
          const isCorrect = option === currentQuestion.correctAnswer;
          const isSelected = option === selectedAnswer;
          
          return (
            <button
              key={index}
              onClick={() => !hasSubmitted && setSelectedAnswer(option)}
              className={`w-full p-4 text-left rounded-lg transition-colors flex items-center justify-between ${
                hasSubmitted
                  ? isCorrect
                    ? 'bg-green-100 border-green-500'
                    : isSelected
                    ? 'bg-red-100 border-red-500'
                    : 'bg-gray-50'
                  : isSelected
                  ? 'bg-blue-100 border-blue-500'
                  : 'bg-gray-50 hover:bg-gray-100'
              } border-2`}
              disabled={hasSubmitted}
            >
              <span>{option}</span>
              {hasSubmitted && (isCorrect || isSelected) && (
                isCorrect ? (
                  <CheckCircle className="w-5 h-5 text-green-500" />
                ) : (
                  <XCircle className="w-5 h-5 text-red-500" />
                )
              )}
            </button>
          );
        })}
      </div>

      {showExplanation && currentQuestion.explanation && (
        <div className="mt-4 p-4 bg-blue-50 rounded-md">
          <p className="text-sm text-blue-800">{currentQuestion.explanation}</p>
        </div>
      )}

      <div className="mt-6">
        {!hasSubmitted ? (
          <button
            onClick={handleSubmit}
            disabled={!selectedAnswer}
            className="w-full bg-blue-500 text-white py-2 px-4 rounded-md hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Submit Answer
          </button>
        ) : (
          <button
            onClick={handleNext}
            className="w-full bg-green-500 text-white py-2 px-4 rounded-md hover:bg-green-600"
          >
            {currentQuestionIndex === questions.length - 1 ? 'Finish' : 'Next Question'}
          </button>
        )}
      </div>
    </div>
  );
}