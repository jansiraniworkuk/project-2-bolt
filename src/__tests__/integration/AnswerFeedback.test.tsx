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
    getQuestionHistory: vi.fn(() => new Map()),
    getTestedChapters: vi.fn(),
    saveTestedChapters: vi.fn()
  }
}));

describe('Answer Feedback Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (storage.getProgress as jest.Mock).mockResolvedValue({});
    (storage.getTestedChapters as jest.Mock).mockResolvedValue([]);
  });

  describe('Practice Questions', () => {
    it('shows explanation after submitting each answer', async () => {
      render(<App />);

      // Start first chapter
      await userEvent.click(screen.getByText('Place Value'));

      // Answer first question
      const options = screen.getAllByRole('button', { name: /Option [A-D]/ });
      await userEvent.click(options[0]);
      await userEvent.click(screen.getByText('Submit Answer'));

      // Verify explanation is shown
      expect(screen.getByText(/This is a sample explanation/)).toBeInTheDocument();

      // Move to next question
      await userEvent.click(screen.getByText('Next Question'));

      // Answer second question
      const nextOptions = screen.getAllByRole('button', { name: /Option [A-D]/ });
      await userEvent.click(nextOptions[0]);
      await userEvent.click(screen.getByText('Submit Answer'));

      // Verify explanation is shown for second question
      expect(screen.getByText(/This is a sample explanation/)).toBeInTheDocument();
    });

    it('shows explanation for last question before showing test complete screen', async () => {
      render(<App />);

      // Start first chapter
      await userEvent.click(screen.getByText('Place Value'));

      // Answer first question
      const firstOptions = screen.getAllByRole('button', { name: /Option [A-D]/ });
      await userEvent.click(firstOptions[0]);
      await userEvent.click(screen.getByText('Submit Answer'));
      await userEvent.click(screen.getByText('Next Question'));

      // Answer last question
      const lastOptions = screen.getAllByRole('button', { name: /Option [A-D]/ });
      await userEvent.click(lastOptions[0]);
      await userEvent.click(screen.getByText('Submit Answer'));

      // Verify explanation is shown before test complete screen
      expect(screen.getByText(/This is a sample explanation/)).toBeInTheDocument();
      expect(screen.queryByText('Test Complete!')).not.toBeInTheDocument();

      // Click finish to see test complete screen
      await userEvent.click(screen.getByText('Finish'));
      expect(screen.getByText('Test Complete!')).toBeInTheDocument();
    });

    it('maintains feedback visibility when navigating away and back', async () => {
      render(<App />);

      // Start first chapter
      await userEvent.click(screen.getByText('Place Value'));

      // Answer question
      const options = screen.getAllByRole('button', { name: /Option [A-D]/ });
      await userEvent.click(options[0]);
      await userEvent.click(screen.getByText('Submit Answer'));

      // Verify explanation is shown
      const explanation = screen.getByText(/This is a sample explanation/);
      expect(explanation).toBeInTheDocument();

      // Try to navigate away
      await userEvent.click(screen.getByText('Home'));

      // Verify explanation is still visible
      expect(explanation).toBeInTheDocument();
    });

    it('shows correct/incorrect indicators with feedback', async () => {
      render(<App />);

      // Start first chapter
      await userEvent.click(screen.getByText('Place Value'));

      // Answer correctly
      const options = screen.getAllByRole('button', { name: /Option [A-D]/ });
      await userEvent.click(options[0]); // Correct answer
      await userEvent.click(screen.getByText('Submit Answer'));

      // Verify correct answer indicator
      expect(screen.getByTestId('check-circle')).toBeInTheDocument();
      expect(screen.getByText(/This is a sample explanation/)).toBeInTheDocument();

      // Move to next question
      await userEvent.click(screen.getByText('Next Question'));

      // Answer incorrectly
      const nextOptions = screen.getAllByRole('button', { name: /Option [A-D]/ });
      await userEvent.click(nextOptions[1]); // Incorrect answer
      await userEvent.click(screen.getByText('Submit Answer'));

      // Verify incorrect answer indicator
      expect(screen.getByTestId('x-circle')).toBeInTheDocument();
      expect(screen.getByText(/This is a sample explanation/)).toBeInTheDocument();
    });
  });

  describe('Revision Test', () => {
    beforeEach(() => {
      // Mock progress with chapters ready for revision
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
      (storage.getProgress as jest.Mock).mockResolvedValue(mockProgress);
    });

    it('shows explanation after each answer in revision test', async () => {
      render(<App />);

      // Wait for revision test to appear
      await screen.findByText('Revision Test');

      // Answer first question
      const options = screen.getAllByRole('button', { name: /Option [A-D]/ });
      await userEvent.click(options[0]);
      await userEvent.click(screen.getByText('Submit Answer'));

      // Verify explanation is shown
      expect(screen.getByText(/This is a sample explanation/)).toBeInTheDocument();

      // Move to next question
      await userEvent.click(screen.getByText('Next'));

      // Answer second question
      const nextOptions = screen.getAllByRole('button', { name: /Option [A-D]/ });
      await userEvent.click(nextOptions[0]);
      await userEvent.click(screen.getByText('Submit Answer'));

      // Verify explanation is shown for second question
      expect(screen.getByText(/This is a sample explanation/)).toBeInTheDocument();
    });

    it('shows explanation for last question before showing completion screen', async () => {
      render(<App />);

      // Wait for revision test to appear
      await screen.findByText('Revision Test');

      // Answer first question
      const firstOptions = screen.getAllByRole('button', { name: /Option [A-D]/ });
      await userEvent.click(firstOptions[0]);
      await userEvent.click(screen.getByText('Submit Answer'));
      await userEvent.click(screen.getByText('Next'));

      // Answer last question
      const lastOptions = screen.getAllByRole('button', { name: /Option [A-D]/ });
      await userEvent.click(lastOptions[0]);
      await userEvent.click(screen.getByText('Submit Answer'));

      // Verify explanation is shown before completion screen
      expect(screen.getByText(/This is a sample explanation/)).toBeInTheDocument();
      expect(screen.queryByText('Revision Test Complete!')).not.toBeInTheDocument();

      // Click finish to see completion screen
      await userEvent.click(screen.getByText('Finish'));
      expect(screen.getByText('Revision Test Complete!')).toBeInTheDocument();
    });

    it('shows all explanations on revision test completion screen', async () => {
      render(<App />);

      // Wait for revision test to appear
      await screen.findByText('Revision Test');

      // Complete all questions
      for (let i = 0; i < 2; i++) {
        const options = screen.getAllByRole('button', { name: /Option [A-D]/ });
        await userEvent.click(options[0]);
        await userEvent.click(screen.getByText('Submit Answer'));

        if (i < 1) {
          await userEvent.click(screen.getByText('Next'));
        } else {
          await userEvent.click(screen.getByText('Finish'));
        }
      }

      // Verify all explanations are shown on completion screen
      const explanations = screen.getAllByText(/This is a sample explanation/);
      expect(explanations).toHaveLength(2);
    });

    it('preserves last question feedback when navigating away', async () => {
      render(<App />);

      // Wait for revision test to appear
      await screen.findByText('Revision Test');

      // Answer first question
      const firstOptions = screen.getAllByRole('button', { name: /Option [A-D]/ });
      await userEvent.click(firstOptions[0]);
      await userEvent.click(screen.getByText('Submit Answer'));
      await userEvent.click(screen.getByText('Next'));

      // Answer last question
      const lastOptions = screen.getAllByRole('button', { name: /Option [A-D]/ });
      await userEvent.click(lastOptions[0]);
      await userEvent.click(screen.getByText('Submit Answer'));

      // Try to navigate away
      await userEvent.click(screen.getByText('Home'));

      // Verify explanation is still visible
      expect(screen.getByText(/This is a sample explanation/)).toBeInTheDocument();
    });
  });
});