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

describe('Chapter Progression', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (storage.getProgress as jest.Mock).mockResolvedValue({});
    (storage.getTestedChapters as jest.Mock).mockResolvedValue([]);
  });

  const completeTestWithScore = async (score: number) => {
    // Answer questions to achieve the desired score
    const questionsToAnswer = 2; // Number of questions per test
    const correctAnswers = Math.round((score / 100) * questionsToAnswer);
    
    for (let i = 0; i < questionsToAnswer; i++) {
      const options = screen.getAllByRole('button', { name: /Option [A-D]/ });
      // Select correct answer for the first N questions to achieve desired score
      await userEvent.click(options[i < correctAnswers ? 0 : 1]);
      await userEvent.click(screen.getByText('Submit Answer'));
      
      if (i < questionsToAnswer - 1) {
        await userEvent.click(screen.getByText('Next Question'));
      }
    }
  };

  const completeChapterWithHighScores = async (numTests: number) => {
    for (let i = 0; i < numTests; i++) {
      await completeTestWithScore(95);
      if (i < numTests - 1) {
        await userEvent.click(screen.getByText('Continue practice'));
      }
    }
  };

  describe('Chapter Progression Scenarios', () => {
    it('Scenario 1: Shows chapter 2 practice after completing chapter 1 with 3 high scores', async () => {
      // Start with fresh progress
      render(<App />);
      
      // Start first chapter
      await userEvent.click(screen.getByText('Place Value'));
      
      // Complete three tests with high scores
      await completeChapterWithHighScores(3);
      
      // Verify chapter 1 is in revision
      expect(screen.getByText(/This chapter is now in revision/)).toBeInTheDocument();
      
      // Continue to next chapter
      await userEvent.click(screen.getByText('Continue to next chapter'));
      
      // Verify we're on chapter 2 practice
      expect(screen.getByText('Order and Compare')).toBeInTheDocument();
      expect(screen.getByText('Question 1 of')).toBeInTheDocument();
      
      // Verify progress was saved correctly
      expect(storage.saveProgress).toHaveBeenCalledWith(
        expect.objectContaining({
          1: expect.objectContaining({
            status: 'in_revision',
            consecutiveHighScores: 3
          })
        })
      );
    });

    it('Scenario 2: Shows revision test after completing chapter 2 with 3 high scores', async () => {
      // Mock initial progress with chapter 1 in revision
      const mockProgress: Record<number, ChapterProgress> = {
        1: {
          chapterId: 1,
          completed: 5,
          total: 5,
          score: 95,
          status: 'in_revision',
          consecutiveHighScores: 3
        }
      };
      (storage.getProgress as jest.Mock).mockResolvedValue(mockProgress);
      
      render(<App />);
      
      // Start second chapter
      await userEvent.click(screen.getByText('Order and Compare'));
      
      // Complete three tests with high scores
      await completeChapterWithHighScores(3);
      
      // Verify chapter 2 is in revision
      expect(screen.getByText(/This chapter is now in revision/)).toBeInTheDocument();
      
      // Continue to next step
      await userEvent.click(screen.getByText('Continue to next chapter'));
      
      // Verify revision test appears
      expect(screen.getByText('Revision Test')).toBeInTheDocument();
      
      // Verify progress was saved correctly
      expect(storage.saveProgress).toHaveBeenCalledWith(
        expect.objectContaining({
          1: expect.objectContaining({
            status: 'in_revision'
          }),
          2: expect.objectContaining({
            status: 'in_revision',
            consecutiveHighScores: 3
          })
        })
      );
    });

    it('maintains correct progression when revisiting chapters', async () => {
      // Mock initial progress with chapter 1 in revision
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
          completed: 2,
          total: 2,
          score: 85,
          status: 'practice_inprogress',
          consecutiveHighScores: 1
        }
      };
      (storage.getProgress as jest.Mock).mockResolvedValue(mockProgress);
      
      render(<App />);
      
      // Verify chapter statuses are displayed correctly
      const chapter1 = screen.getByText('Place Value').closest('div');
      const chapter2 = screen.getByText('Order and Compare').closest('div');
      
      expect(chapter1).toHaveTextContent('In Revision');
      expect(chapter2).toHaveTextContent('In Practice');
      
      // Complete chapter 2 with high scores
      await userEvent.click(screen.getByText('Order and Compare'));
      await completeChapterWithHighScores(2); // Only need 2 more since we already have 1
      
      // Verify revision test appears
      expect(screen.getByText('Revision Test')).toBeInTheDocument();
    });

    it('shows correct next step after completing revision test', async () => {
      // Mock initial progress with both chapters in revision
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
      
      render(<App />);
      
      // Verify revision test is shown
      expect(screen.getByText('Revision Test')).toBeInTheDocument();
      
      // Complete revision test
      const questions = screen.getAllByRole('button', { name: /Option [A-D]/ });
      for (let i = 0; i < questions.length; i += 4) {
        await userEvent.click(questions[i]);
        await userEvent.click(screen.getByText(i < questions.length - 4 ? 'Next' : 'Finish'));
      }
      
      // Continue to next chapter
      await userEvent.click(screen.getByText('Continue'));
      
      // Verify we move to chapter 3
      expect(screen.getByText('Written addition')).toBeInTheDocument();
    });
  });
});