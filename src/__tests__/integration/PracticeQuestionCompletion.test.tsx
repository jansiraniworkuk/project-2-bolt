import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../App';
import { storage } from '../../lib/storage';
import { ChapterProgress } from '../../types';

// Mock storage
vi.mock('../../lib/storage', () => ({
  storage: {
    saveProgress: vi.fn(),
    getProgress: vi.fn(),
    saveQuestionHistory: vi.fn(),
    getQuestionHistory: vi.fn(() => new Map())
  }
}));

describe('Practice Question Completion Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (storage.getProgress as any).mockResolvedValue({});
  });

  const completePracticeTest = async (answers: number[]) => {
    for (let i = 0; i < answers.length; i++) {
      // Select answer
      const options = screen.getAllByRole('button', { name: /Option [A-D]/ });
      await userEvent.click(options[answers[i]]);
      
      // Submit answer
      await userEvent.click(screen.getByText('Submit Answer'));
      
      // Move to next question if not last
      if (i < answers.length - 1) {
        await userEvent.click(screen.getByText('Next Question'));
      }
    }
  };

  it('shows test complete screen with score after finishing practice questions', async () => {
    render(<App />);
    
    // Start first chapter
    await userEvent.click(screen.getByText('Place Value'));
    
    // Complete test with all correct answers
    await completePracticeTest([0, 0]); // All correct answers

    // Verify completion screen elements
    expect(screen.getByText('Test Complete!')).toBeInTheDocument();
    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(screen.getByText(/2 out of 2 questions correct/)).toBeInTheDocument();
  });

  it('shows partial score when some practice answers are incorrect', async () => {
    render(<App />);
    
    // Start first chapter
    await userEvent.click(screen.getByText('Place Value'));
    
    // Complete test with mixed answers
    await completePracticeTest([0, 1]); // One correct, one incorrect

    // Verify score calculation
    expect(screen.getByText('50%')).toBeInTheDocument();
    expect(screen.getByText(/1 out of 2 questions correct/)).toBeInTheDocument();
  });

  it('shows consecutive high scores progress', async () => {
    // Mock initial progress
    const mockProgress: Record<number, ChapterProgress> = {
      1: {
        chapterId: 1,
        completed: 2,
        total: 2,
        score: 95,
        status: 'practice_inprogress',
        consecutiveHighScores: 2
      }
    };
    
    (storage.getProgress as any).mockResolvedValue(mockProgress);
    
    render(<App />);
    
    // Start first chapter
    await userEvent.click(screen.getByText('Place Value'));
    
    // Complete test with high score
    await completePracticeTest([0, 0]); // All correct answers

    // Verify consecutive high scores message
    expect(screen.getByText(/Consecutive high scores: 3/)).toBeInTheDocument();
  });

  it('shows progress toward revision status', async () => {
    // Mock initial progress
    const mockProgress: Record<number, ChapterProgress> = {
      1: {
        chapterId: 1,
        completed: 2,
        total: 2,
        score: 95,
        status: 'practice_inprogress',
        consecutiveHighScores: 2
      }
    };
    
    (storage.getProgress as any).mockResolvedValue(mockProgress);
    
    render(<App />);
    
    // Start first chapter
    await userEvent.click(screen.getByText('Place Value'));
    
    // Complete test with high score
    await completePracticeTest([0, 0]); // All correct answers

    // Verify revision status message
    expect(screen.getByText(/This chapter is now in revision/)).toBeInTheDocument();
  });

  it('shows continue practice button when not ready for revision', async () => {
    render(<App />);
    
    // Start first chapter
    await userEvent.click(screen.getByText('Place Value'));
    
    // Complete test with mixed answers
    await completePracticeTest([0, 1]); // One correct, one incorrect

    // Verify continue practice button
    const continueButton = screen.getByText('Continue practice');
    expect(continueButton).toBeInTheDocument();
    
    // Click continue and verify new test starts
    await userEvent.click(continueButton);
    expect(screen.getByText('Question 1 of 2')).toBeInTheDocument();
  });

  it('shows continue to next chapter button when reaching revision status', async () => {
    // Mock initial progress close to revision
    const mockProgress: Record<number, ChapterProgress> = {
      1: {
        chapterId: 1,
        completed: 2,
        total: 2,
        score: 95,
        status: 'practice_inprogress',
        consecutiveHighScores: 2
      }
    };
    
    (storage.getProgress as any).mockResolvedValue(mockProgress);
    
    render(<App />);
    
    // Start first chapter
    await userEvent.click(screen.getByText('Place Value'));
    
    // Complete test with high score to reach revision
    await completePracticeTest([0, 0]); // All correct answers

    // Verify next chapter button
    const nextButton = screen.getByText('Continue to next chapter');
    expect(nextButton).toBeInTheDocument();
    
    // Click next and verify we move to next chapter
    await userEvent.click(nextButton);
    expect(screen.getByText('Order and Compare')).toBeInTheDocument();
  });

  it('maintains score display when navigating away and back', async () => {
    render(<App />);
    
    // Start first chapter
    await userEvent.click(screen.getByText('Place Value'));
    
    // Complete test
    await completePracticeTest([0, 0]); // All correct answers

    // Navigate away
    await userEvent.click(screen.getByText('Home'));
    
    // Start chapter again
    await userEvent.click(screen.getByText('Place Value'));
    
    // Verify previous score is shown
    expect(screen.getByText('Best: 100%')).toBeInTheDocument();
  });

  it('shows explanation after each answer before showing final score', async () => {
    render(<App />);
    
    // Start first chapter
    await userEvent.click(screen.getByText('Place Value'));
    
    // Answer first question
    const options = screen.getAllByRole('button', { name: /Option [A-D]/ });
    await userEvent.click(options[0]);
    await userEvent.click(screen.getByText('Submit Answer'));
    
    // Verify explanation is shown
    expect(screen.getByText(/This is a sample explanation/)).toBeInTheDocument();
    
    // Verify score is not shown yet
    expect(screen.queryByText('Test Complete!')).not.toBeInTheDocument();
    
    // Complete second question
    await userEvent.click(screen.getByText('Next Question'));
    const nextOptions = screen.getAllByRole('button', { name: /Option [A-D]/ });
    await userEvent.click(nextOptions[0]);
    await userEvent.click(screen.getByText('Submit Answer'));
    
    // Verify final score is now shown
    expect(screen.getByText('Test Complete!')).toBeInTheDocument();
    expect(screen.getByText('100%')).toBeInTheDocument();
  });
});