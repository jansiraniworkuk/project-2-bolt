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
    saveTestedChapters: vi.fn(),
    savePracticeState: vi.fn(),
    getPracticeState: vi.fn()
  }
}));

describe('Question Display Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (storage.getProgress as jest.Mock).mockResolvedValue({});
    (storage.getTestedChapters as jest.Mock).mockResolvedValue([]);
    (storage.getPracticeState as jest.Mock).mockResolvedValue(null);
  });

  describe('Practice Questions', () => {
    it('shows correct number of questions per test', async () => {
      render(<App />);

      // Start first chapter
      await userEvent.click(screen.getByText('Place Value'));

      // Verify first question is shown
      expect(screen.getByText('Question 1 of 2')).toBeInTheDocument();
      expect(screen.getByText(/This is a sample question/)).toBeInTheDocument();

      // Answer first question
      const options = screen.getAllByRole('button', { name: /Option [A-D]/ });
      await userEvent.click(options[0]);
      await userEvent.click(screen.getByText('Submit Answer'));
      await userEvent.click(screen.getByText('Next Question'));

      // Verify second question is shown
      expect(screen.getByText('Question 2 of 2')).toBeInTheDocument();
    });

    it('shows all question components correctly', async () => {
      render(<App />);

      await userEvent.click(screen.getByText('Place Value'));

      // Verify question components
      expect(screen.getByText(/This is a sample question/)).toBeInTheDocument();
      const options = screen.getAllByRole('button', { name: /Option [A-D]/ });
      expect(options).toHaveLength(4);
      expect(screen.getByText('Submit Answer')).toBeDisabled();

      // Verify difficulty indicator
      expect(screen.getByText('basic')).toBeInTheDocument();

      // Select an answer
      await userEvent.click(options[0]);
      expect(screen.getByText('Submit Answer')).toBeEnabled();
    });

    it('maintains question state when navigating away and back', async () => {
      render(<App />);

      // Start chapter and answer first question
      await userEvent.click(screen.getByText('Place Value'));
      const options = screen.getAllByRole('button', { name: /Option [A-D]/ });
      await userEvent.click(options[0]);
      await userEvent.click(screen.getByText('Submit Answer'));

      // Navigate home
      await userEvent.click(screen.getByText('Home'));

      // Return to chapter
      await userEvent.click(screen.getByText('Place Value'));

      // Verify state is maintained
      expect(screen.getByText(/This is a sample explanation/)).toBeInTheDocument();
      expect(screen.getByText('Next Question')).toBeInTheDocument();
    });

    it('shows new questions when starting a new test', async () => {
      render(<App />);

      // Complete first test
      await userEvent.click(screen.getByText('Place Value'));
      
      for (let i = 0; i < 2; i++) {
        const options = screen.getAllByRole('button', { name: /Option [A-D]/ });
        await userEvent.click(options[0]);
        await userEvent.click(screen.getByText('Submit Answer'));
        if (i === 0) await userEvent.click(screen.getByText('Next Question'));
      }

      // Start new test
      await userEvent.click(screen.getByText('Continue practice'));

      // Verify we're back to question 1
      expect(screen.getByText('Question 1 of 2')).toBeInTheDocument();
      expect(screen.queryByText(/This is a sample explanation/)).not.toBeInTheDocument();
    });
  });

  describe('Revision Test Questions', () => {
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

    it('shows questions from both chapters in revision test', async () => {
      render(<App />);

      // Wait for revision test to appear
      await screen.findByText('Revision Test');

      // Verify first question is shown
      expect(screen.getByText(/Question 1 of/)).toBeInTheDocument();
      expect(screen.getByText(/This is a sample question/)).toBeInTheDocument();

      // Answer and move to next question
      const firstOptions = screen.getAllByRole('button', { name: /Option [A-D]/ });
      await userEvent.click(firstOptions[0]);
      await userEvent.click(screen.getByText('Submit Answer'));
      await userEvent.click(screen.getByText('Next'));

      // Verify second question is shown
      expect(screen.getByText(/Question 2 of/)).toBeInTheDocument();
    });

    it('shows timer for revision test questions', async () => {
      render(<App />);

      await screen.findByText('Revision Test');

      // Verify timer is shown
      expect(screen.getByText(/\d+:\d+/)).toBeInTheDocument();
    });

    it('maintains revision test state when navigating away and back', async () => {
      render(<App />);

      await screen.findByText('Revision Test');

      // Answer first question
      const options = screen.getAllByRole('button', { name: /Option [A-D]/ });
      await userEvent.click(options[0]);
      await userEvent.click(screen.getByText('Submit Answer'));

      // Navigate home
      await userEvent.click(screen.getByText('Home'));
      await userEvent.click(screen.getByText(/continue it later/));

      // Return to revision test
      await userEvent.click(screen.getByText('Continue Revision Test'));

      // Verify state is maintained
      expect(screen.getByText(/This is a sample explanation/)).toBeInTheDocument();
      expect(screen.getByText('Next')).toBeInTheDocument();
    });

    it('shows progress indicator during revision test', async () => {
      render(<App />);

      await screen.findByText('Revision Test');

      // Verify progress bar exists
      const progressBar = screen.getByRole('progressbar');
      expect(progressBar).toBeInTheDocument();

      // Answer first question
      const options = screen.getAllByRole('button', { name: /Option [A-D]/ });
      await userEvent.click(options[0]);
      await userEvent.click(screen.getByText('Submit Answer'));
      await userEvent.click(screen.getByText('Next'));

      // Verify progress updates
      expect(progressBar).toHaveStyle({ width: '50%' });
    });
  });
});