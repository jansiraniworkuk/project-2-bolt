import React, { useState, useEffect } from 'react';
import { RevisionTest as RevisionTestType, Question } from '../types';
import { Clock, CheckCircle, XCircle, Trophy } from 'lucide-react';
import { storage } from '../lib/storage';

interface RevisionTestProps {
  test: RevisionTestType;
  onComplete: (results: { score: number; answers: Record<string, string> }) => void;
}

export function RevisionTest({ test, onComplete }: RevisionTestProps) {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [timeRemaining, setTimeRemaining] = useState(test.questions.length * test.config.timePerQuestion);
  const [showResults, setShowResults] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);

  // Load saved state on mount
  useEffect(() => {
    const loadState = async () => {
      const savedState = await storage.getRevisionTestState();
      if (savedState && savedState.test.id === test.id) {
        setCurrentQuestionIndex(savedState.currentQuestionIndex);
        setAnswers(savedState.answers);
        setTimeRemaining(savedState.timeRemaining);
        setShowResults(savedState.showResults);
        setShowFeedback(savedState.showFeedback);
      }
    };
    loadState();
  }, [test.id]);

  // Save state whenever it changes
  useEffect(() => {
    const state: RevisionTestState = {
      test,
      currentQuestionIndex,
      answers,
      timeRemaining,
      showResults,
      showFeedback
    };
    storage.saveRevisionTestState(state).catch(console.error);
  }, [test, currentQuestionIndex, answers, timeRemaining, showResults, showFeedback]);

  // Timer effect
  React.useEffect(() => {
    if (timeRemaining <= 0 || showResults) return;

    const timer = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          handleTestComplete();
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [timeRemaining, showResults]);

  const currentQuestion = test.questions[currentQuestionIndex];

  const handleAnswer = (answer: string) => {
    setAnswers(prev => ({
      ...prev,
      [currentQuestion.id]: answer
    }));
  };

  const handleSubmit = () => {
    if (!answers[currentQuestion.id]) return;
    setShowFeedback(true);
  };

  const handleNext = () => {
    setShowFeedback(false);
    if (currentQuestionIndex === test.questions.length - 1) {
      handleTestComplete();
    } else {
      setCurrentQuestionIndex(prev => prev + 1);
    }
  };

  const handleTestComplete = () => {
    const score = calculateScore();
    setShowResults(true);
  };

  const calculateScore = () => {
    const correctAnswers = test.questions.reduce((count, question) => {
      return count + (answers[question.id] === question.correctAnswer ? 1 : 0);
    }, 0);
    return (correctAnswers / test.questions.length) * 100;
  };

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  if (showResults) {
    const score = calculateScore();
    const correctAnswers = test.questions.reduce((count, question) => {
      return count + (answers[question.id] === question.correctAnswer ? 1 : 0);
    }, 0);

    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-white rounded-lg shadow-lg p-8">
          <div className="text-center mb-8">
            <Trophy className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
            <h2 className="text-3xl font-bold mb-2">Revision Test Complete!</h2>
            <div className="text-6xl font-bold text-blue-600 mb-4">
              {Math.round(score)}%
            </div>
            <p className="text-gray-600 mb-2">
              You got {correctAnswers} out of {test.questions.length} questions correct
            </p>
            <p className="text-sm text-gray-500">
              {score >= 90 ? 'Excellent work!' : 
               score >= 75 ? 'Good job!' : 
               'Keep practicing to improve!'}
            </p>
          </div>

          <div className="space-y-6">
            {test.questions.map((question, index) => {
              const userAnswer = answers[question.id];
              const isCorrect = userAnswer === question.correctAnswer;

              return (
                <div
                  key={question.id}
                  className={`p-4 rounded-lg ${
                    isCorrect ? 'bg-green-50' : 'bg-red-50'
                  }`}
                >
                  <div className="flex items-start space-x-3">
                    {isCorrect ? (
                      <CheckCircle className="w-6 h-6 text-green-500 flex-shrink-0 mt-1" />
                    ) : (
                      <XCircle className="w-6 h-6 text-red-500 flex-shrink-0 mt-1" />
                    )}
                    <div>
                      <p className="font-medium mb-2">
                        Question {index + 1}: {question.question}
                      </p>
                      <p className="text-sm">
                        Your answer: {userAnswer || 'Not answered'}
                      </p>
                      {!isCorrect && (
                        <p className="text-sm text-green-600 mt-1">
                          Correct answer: {question.correctAnswer}
                        </p>
                      )}
                      {question.explanation && (
                        <p className="text-sm text-gray-600 mt-2">
                          {question.explanation}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-8 flex justify-center">
            <button
              onClick={() => onComplete({ score, answers })}
              className="px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
            >
              Continue
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="bg-white rounded-lg shadow-lg p-8">
        <div className="flex justify-between items-center mb-8">
          <h2 className="text-2xl font-bold">Revision Test</h2>
          <div className="flex items-center space-x-2 text-gray-600">
            <Clock className="w-5 h-5" />
            <span>{formatTime(timeRemaining)}</span>
          </div>
        </div>

        <div className="mb-4">
          <div className="flex justify-between text-sm text-gray-600 mb-2">
            <span>Question {currentQuestionIndex + 1} of {test.questions.length}</span>
            <span className={`px-2 py-1 rounded ${
              currentQuestion.difficulty === 'basic' ? 'bg-green-100 text-green-800' :
              currentQuestion.difficulty === 'intermediate' ? 'bg-yellow-100 text-yellow-800' :
              'bg-red-100 text-red-800'
            }`}>
              {currentQuestion.difficulty}
            </span>
          </div>
          <div className="h-2 bg-gray-200 rounded-full">
            <div
              className="h-2 bg-blue-500 rounded-full transition-all duration-300"
              style={{ width: `${((currentQuestionIndex + 1) / test.questions.length) * 100}%` }}
            />
          </div>
        </div>

        <div className="mb-8">
          <h3 className="text-lg font-medium mb-4">{currentQuestion.question}</h3>
          <div className="space-y-3">
            {currentQuestion.options.map((option, index) => {
              const isSelected = answers[currentQuestion.id] === option;
              const isCorrect = option === currentQuestion.correctAnswer;
              const showCorrectness = showFeedback;

              return (
                <button
                  key={option}
                  onClick={() => !showFeedback && handleAnswer(option)}
                  className={`w-full p-4 text-left rounded-lg transition-colors flex items-center justify-between ${
                    showFeedback
                      ? isCorrect
                        ? 'bg-green-100 border-green-500'
                        : isSelected
                        ? 'bg-red-100 border-red-500'
                        : 'bg-gray-50'
                      : isSelected
                      ? 'bg-blue-100 border-blue-500'
                      : 'bg-gray-50 hover:bg-gray-100'
                  } border-2`}
                  disabled={showFeedback}
                >
                  <div>
                    <span className="font-medium">{['A', 'B', 'C', 'D'][index]}.</span> {option}
                  </div>
                  {showFeedback && (isCorrect || isSelected) && (
                    <div className="flex-shrink-0">
                      {isCorrect ? (
                        <CheckCircle className="w-5 h-5 text-green-500" />
                      ) : (
                        <XCircle className="w-5 h-5 text-red-500" />
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {showFeedback && currentQuestion.explanation && (
            <div className="mt-4 p-4 bg-blue-50 rounded-md">
              <p className="text-sm text-blue-800">{currentQuestion.explanation}</p>
            </div>
          )}
        </div>

        <div className="flex justify-between">
          <button
            onClick={() => setCurrentQuestionIndex(prev => Math.max(0, prev - 1))}
            className="px-4 py-2 text-gray-600 hover:text-gray-900 disabled:opacity-50"
            disabled={currentQuestionIndex === 0 || showFeedback}
          >
            Previous
          </button>
          {!showFeedback ? (
            <button
              onClick={handleSubmit}
              className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50"
              disabled={!answers[currentQuestion.id]}
            >
              Submit Answer
            </button>
          ) : (
            <button
              onClick={handleNext}
              className="px-6 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600"
            >
              {currentQuestionIndex === test.questions.length - 1 ? 'Finish' : 'Next'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}