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

describe('Revision Test Feedback Integration', () => {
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

  it('shows feedback throughout entire revision test flow', async () => {
    await setupRevisionTest();

    // Answer first question
    const firstAnswer = screen.getAllByRole('button', { name: /Option [A-D]/ })[0];
    await userEvent.click(firstAnswer);
    await userEvent.click(screen.getByText('Submit Answer'));

    // Verify feedback is shown
    expect(screen.getByText(/This is a sample explanation/)).toBeInTheDocument();

    // Move to next question
    await userEvent.click(screen.getByText('Next'));

    // Answer second question
    const secondAnswer = screen.getAllByRole('button', { name: /Option [A-D]/ })[0];
    await userEvent.click(secondAnswer);
    await userEvent.click(screen.getByText('Submit Answer'));

    // Verify feedback is shown again
    expect(screen.getByText(/This is a sample explanation/)).toBeInTheDocument();

    // Complete test
    await userEvent.click(screen.getByText('Finish'));

    // Verify final results show all feedback
    expect(screen.getAllByText(/This is a sample explanation/).length).toBe(2);
  });

  it('preserves feedback when navigating away and back', async () => {
    await setupRevisionTest();

    // Start answering questions
    const firstAnswer = screen.getAllByRole('button', { name: /Option [A-D]/ })[0];
    await userEvent.click(firstAnswer);
    await userEvent.click(screen.getByText('Submit Answer'));

    // Try to navigate away
    await userEvent.click(screen.getByText('Home'));

    // Verify warning appears
    expect(screen.getByText(/Are you sure/)).toBeInTheDocument();

    // Cancel navigation
    await userEvent.click(screen.getByText(/continue it later/));

    // Verify feedback is still visible
    expect(screen.getByText(/This is a sample explanation/)).toBeInTheDocument();
  });

  it('maintains correct answer highlighting through navigation', async () => {
    await setupRevisionTest();

    // Answer first question correctly
    const correctAnswer = screen.getAllByRole('button', { name: /Option [A-D]/ })[0];
    await userEvent.click(correctAnswer);
    await userEvent.click(screen.getByText('Submit Answer'));

    // Verify correct answer is highlighted
    expect(correctAnswer).toHaveClass('bg-green-100');

    // Move to next question
    await userEvent.click(screen.getByText('Next'));

    // Answer second question incorrectly
    const wrongAnswer = screen.getAllByRole('button', { name: /Option [A-D]/ })[1];
    await userEvent.click(wrongAnswer);
    await userEvent.click(screen.getByText('Submit Answer'));

    // Verify wrong answer is highlighted in red and correct answer in green
    expect(wrongAnswer).toHaveClass('bg-red-100');
    expect(screen.getAllByRole('button', { name: /Option [A-D]/ })[0]).toHaveClass('bg-green-100');
  });
});