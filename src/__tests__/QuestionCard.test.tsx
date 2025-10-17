import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QuestionCard } from '../components/QuestionCard';
import { Question, ChapterProgress } from '../types';

// Mock the storage module
vi.mock('../lib/storage', () => ({
  storage: {
    saveProgress: vi.fn(),
    getProgress: vi.fn(),
    saveQuestionHistory: vi.fn(),
    getQuestionHistory: vi.fn(() => new Map())
  }
}));

// Mock the question generator module
vi.mock('../lib/questionGenerator', () => ({
  generateQuestionsForChapter: () => mockQuestions
}));

const mockQuestions: Question[] = [
  {
    id: '1.1',
    chapterId: 1,
    question: 'What is 2 + 2?',
    options: ['3', '4', '5', '6'],
    correctAnswer: '4',
    difficulty: 'basic',
    explanation: 'Basic addition'
  },
  {
    id: '1.2',
    chapterId: 1,
    question: 'What is 3 × 3?',
    options: ['6', '7', '9', '12'],
    correctAnswer: '9',
    difficulty: 'intermediate',
    explanation: 'Basic multiplication'
  }
];

const mockProgress: ChapterProgress = {
  chapterId: 1,
  completed: 5,
  total: 10,
  score: 80,
  status: 'practice_inprogress',
  consecutiveHighScores: 0
};

describe('QuestionCard', () => {
  const mockOnAnswer = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  it('shows the first question initially', () => {
    render(<QuestionCard chapterId={1} onAnswer={mockOnAnswer} progress={mockProgress} />);
    
    expect(screen.getByText('What is 2 + 2?')).toBeInTheDocument();
    expect(screen.getByText('Question 1 of 2')).toBeInTheDocument();
  });

  it('allows selecting and submitting an answer', async () => {
    render(<QuestionCard chapterId={1} onAnswer={mockOnAnswer} progress={mockProgress} />);
    
    // Select an answer
    const correctAnswer = screen.getByText('4');
    await userEvent.click(correctAnswer);
    
    // Submit button should be enabled
    const submitButton = screen.getByText('Submit Answer');
    expect(submitButton).not.toBeDisabled();
    
    // Submit the answer
    await userEvent.click(submitButton);
    
    // Check if onAnswer was called with correct parameters
    expect(mockOnAnswer).toHaveBeenCalledWith(true, 0);
  });

  it('updates question history after answering', async () => {
    const { storage } = await import('../lib/storage');
    
    render(<QuestionCard chapterId={1} onAnswer={mockOnAnswer} progress={mockProgress} />);
    
    // Answer the question
    await userEvent.click(screen.getByText('4'));
    await userEvent.click(screen.getByText('Submit Answer'));
    
    // Check if question history was updated
    expect(storage.saveQuestionHistory).toHaveBeenCalled();
  });

  it('shows explanation and next button after submitting', async () => {
    render(<QuestionCard chapterId={1} onAnswer={mockOnAnswer} progress={mockProgress} />);
    
    // Select and submit answer
    await userEvent.click(screen.getByText('4'));
    await userEvent.click(screen.getByText('Submit Answer'));
    
    // Check if explanation is shown
    expect(screen.getByText('Basic addition')).toBeInTheDocument();
    
    // Check if next button is shown
    expect(screen.getByText('Next Question')).toBeInTheDocument();
  });

  it('does not automatically advance to next question after submitting', async () => {
    render(<QuestionCard chapterId={1} onAnswer={mockOnAnswer} progress={mockProgress} />);
    
    // Select and submit first answer
    await userEvent.click(screen.getByText('4'));
    await userEvent.click(screen.getByText('Submit Answer'));
    
    // Advance time
    vi.advanceTimersByTime(1000);
    
    // Should still show first question
    expect(screen.getByText('What is 2 + 2?')).toBeInTheDocument();
    
    // Click next to advance
    await userEvent.click(screen.getByText('Next Question'));
    
    // Now should show second question
    expect(screen.getByText('What is 3 × 3?')).toBeInTheDocument();
  });

  it('shows test complete screen with score after last question', async () => {
    render(<QuestionCard chapterId={1} onAnswer={mockOnAnswer} progress={mockProgress} />);
    
    // Answer first question
    await userEvent.click(screen.getByText('4'));
    await userEvent.click(screen.getByText('Submit Answer'));
    await userEvent.click(screen.getByText('Next Question'));
    
    // Answer second question
    await userEvent.click(screen.getByText('9'));
    await userEvent.click(screen.getByText('Submit Answer'));
    
    // Should show test complete screen
    expect(screen.getByText('Test Complete!')).toBeInTheDocument();
    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(screen.getByText('Continue practice')).toBeInTheDocument();
  });

  it('resets test when clicking continue practice', async () => {
    render(<QuestionCard chapterId={1} onAnswer={mockOnAnswer} progress={mockProgress} />);
    
    // Complete the test
    await userEvent.click(screen.getByText('4'));
    await userEvent.click(screen.getByText('Submit Answer'));
    await userEvent.click(screen.getByText('Next Question'));
    await userEvent.click(screen.getByText('9'));
    await userEvent.click(screen.getByText('Submit Answer'));
    
    // Click continue practice
    await userEvent.click(screen.getByText('Continue practice'));
    
    // Should show first question again
    expect(screen.getByText('What is 2 + 2?')).toBeInTheDocument();
    expect(screen.getByText('Question 1 of 2')).toBeInTheDocument();
  });
});