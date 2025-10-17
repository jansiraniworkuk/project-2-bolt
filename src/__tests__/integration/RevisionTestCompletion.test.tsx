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

describe('Revision Test Completion Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const setupRevisionTest = async () => {
    // Mock progress with two chapters in revision
    const mockProgress: Record<number, ChapterProgress> = {
      1: {
        chapterId: 1,
        completed: 5,
        total: 5,
        score: 95,
        status: 'in_revision',
        consecutiveHighScores: 3
      },
      2: {
        chapterId: 2,
        completed: 5,
        total: 5,
        score: 95,
        status: 'in_revision',
        consecutiveHighScores: 3
      }
    };
    
    (storage.getProgress as any).mockResolvedValue(mockProgress);
    render(<App />);
    
    // Wait for revision test to appear
    await screen.findByText('Revision Test');
  };

  const completeRevisionTest = async (answers: number[]) => {
    for (let i = 0; i < answers.length; i++) {
      // Select answer
      const options = screen.getAllByRole('button', { name: /Option [A-D]/ });
      await userEvent.click(options[answers[i]]);
      
      // Submit answer
      await userEvent.click(screen.getByText('Submit Answer'));
      
      // Move to next question if not last
      if (i < answers.length - 1) {
        await userEvent.click(screen.getByText('Next'));
      } else {
        await userEvent.click(screen.getByText('Finish'));
      }
    }
  };

  it('shows completion screen with score after finishing all questions', async () => {
    await setupRevisionTest();
    await completeRevisionTest([0, 0]); // All correct answers

    // Verify completion screen elements
    expect(screen.getByText('Revision Test Complete!')).toBeInTheDocument();
    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(screen.getByText(/2 out of 2 questions correct/)).toBeInTheDocument();
    expect(screen.getByText('Excellent work!')).toBeInTheDocument();
  });

  it('shows partial score when some answers are incorrect', async () => {
    await setupRevisionTest();
    await completeRevisionTest([0, 1]); // One correct, one incorrect

    // Verify score calculation
    expect(screen.getByText('50%')).toBeInTheDocument();
    expect(screen.getByText(/1 out of 2 questions correct/)).toBeInTheDocument();
    expect(screen.getByText('Keep practicing to improve!')).toBeInTheDocument();
  });

  it('displays detailed feedback for each question on completion', async () => {
    await setupRevisionTest();
    await completeRevisionTest([0, 1]); // One correct, one incorrect

    // Verify feedback for both questions
    const questionFeedback = screen.getAllByText(/This is a sample explanation/);
    expect(questionFeedback).toHaveLength(2);

    // Verify correct/incorrect indicators
    expect(screen.getAllByTestId('check-icon')).toHaveLength(1);
    expect(screen.getAllByTestId('x-icon')).toHaveLength(1);
  });

  it('allows continuing to next chapter after completing revision test', async () => {
    await setupRevisionTest();
    await completeRevisionTest([0, 0]); // All correct answers

    // Click continue
    const continueButton = screen.getByText('Continue');
    await userEvent.click(continueButton);

    // Verify we moved to the next chapter
    expect(screen.getByText('Written addition')).toBeInTheDocument();
  });

  it('maintains revision test state when navigating away and back', async () => {
    await setupRevisionTest();
    
    // Answer first question
    await userEvent.click(screen.getAllByRole('button', { name: /Option [A-D]/ })[0]);
    await userEvent.click(screen.getByText('Submit Answer'));
    
    // Navigate away
    await userEvent.click(screen.getByText('Home'));
    
    // Confirm navigation
    await userEvent.click(screen.getByText(/continue it later/));
    
    // Verify pending revision test is shown
    expect(screen.getByText('Continue Revision Test')).toBeInTheDocument();
    
    // Resume test
    await userEvent.click(screen.getByText('Continue Revision Test'));
    
    // Verify we're back at the same question
    expect(screen.getByText(/Question 1 of/)).toBeInTheDocument();
  });

  it('updates chapter progress after completing revision test', async () => {
    await setupRevisionTest();
    await completeRevisionTest([0, 0]); // All correct answers

    // Complete the revision test
    await userEvent.click(screen.getByText('Continue'));

    // Verify progress was updated
    expect(storage.saveProgress).toHaveBeenCalledWith(
      expect.objectContaining({
        1: expect.objectContaining({
          status: 'in_revision',
          score: 100
        }),
        2: expect.objectContaining({
          status: 'in_revision',
          score: 100
        })
      })
    );
  });
});