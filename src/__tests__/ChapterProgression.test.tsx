import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { storage } from '../lib/storage';
import { ChapterProgress } from '../types';

// Mock storage
vi.mock('../lib/storage', () => ({
  storage: {
    saveProgress: vi.fn(),
    getProgress: vi.fn(),
    saveQuestionHistory: vi.fn(),
    getQuestionHistory: vi.fn(() => new Map())
  }
}));

describe('Chapter Progression', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (storage.getProgress as any).mockResolvedValue({});
  });

  it('starts with first chapter in practice mode', async () => {
    render(<App />);
    
    const firstChapterTitle = screen.getByText('Place Value');
    expect(firstChapterTitle.closest('div')).toHaveTextContent('Not Started');
  });

  it('moves to revision status after 3 consecutive high scores', async () => {
    render(<App />);
    
    // Start first chapter
    await userEvent.click(screen.getByText('Place Value'));
    
    // Complete 3 tests with high scores
    for (let test = 0; test < 3; test++) {
      // Answer questions correctly
      const options = screen.getAllByRole('button', { name: /Option [A-D]/ });
      await userEvent.click(options[0]); // Select first option (correct answer in our mock)
      await userEvent.click(screen.getByText('Submit Answer'));
      
      // Move to next question
      await userEvent.click(screen.getByText('Next Question'));
      
      // Submit second question
      const nextOptions = screen.getAllByRole('button', { name: /Option [A-D]/ });
      await userEvent.click(nextOptions[0]);
      await userEvent.click(screen.getByText('Submit Answer'));
      
      // Verify progress is saved after each test
      expect(storage.saveProgress).toHaveBeenCalled();
      
      if (test < 2) {
        await userEvent.click(screen.getByText('Continue practice'));
      }
    }
    
    // Verify chapter moved to revision status
    expect(storage.saveProgress).toHaveBeenCalledWith(
      expect.objectContaining({
        1: expect.objectContaining({
          status: 'in_revision',
          consecutiveHighScores: 3
        })
      })
    );
  });

  it('automatically moves to next chapter after reaching revision status', async () => {
    render(<App />);
    
    // Start first chapter
    await userEvent.click(screen.getByText('Place Value'));
    
    // Complete 3 tests with high scores
    for (let test = 0; test < 3; test++) {
      // Answer all questions correctly
      for (let q = 0; q < 2; q++) {
        const options = screen.getAllByRole('button', { name: /Option [A-D]/ });
        await userEvent.click(options[0]);
        await userEvent.click(screen.getByText('Submit Answer'));
        
        if (q < 1) {
          await userEvent.click(screen.getByText('Next Question'));
        }
      }
      
      if (test < 2) {
        await userEvent.click(screen.getByText('Continue practice'));
      }
    }
    
    // Verify we moved to the second chapter
    expect(screen.getByText('Order and Compare')).toBeInTheDocument();
  });

  it('resets consecutive high scores when score is below 90%', async () => {
    // Mock initial progress with some high scores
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
    
    // Start practice
    await userEvent.click(screen.getByText('Place Value'));
    
    // Complete test with low score
    const options = screen.getAllByRole('button', { name: /Option [A-D]/ });
    await userEvent.click(options[1]); // Select wrong answer
    await userEvent.click(screen.getByText('Submit Answer'));
    
    // Verify consecutive high scores were reset
    expect(storage.saveProgress).toHaveBeenCalledWith(
      expect.objectContaining({
        1: expect.objectContaining({
          consecutiveHighScores: 0
        })
      })
    );
  });

  it('triggers revision test when two chapters reach revision status', async () => {
    // Mock progress with one chapter in revision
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
    
    (storage.getProgress as any).mockResolvedValue(mockProgress);
    
    render(<App />);
    
    // Complete second chapter to reach revision status
    await userEvent.click(screen.getByText('Order and Compare'));
    
    // Complete 3 tests with high scores
    for (let test = 0; test < 3; test++) {
      for (let q = 0; q < 2; q++) {
        const options = screen.getAllByRole('button', { name: /Option [A-D]/ });
        await userEvent.click(options[0]);
        await userEvent.click(screen.getByText('Submit Answer'));
        
        if (q < 1) {
          await userEvent.click(screen.getByText('Next Question'));
        }
      }
      
      if (test < 2) {
        await userEvent.click(screen.getByText('Continue practice'));
      }
    }
    
    // Verify revision test appears
    expect(screen.getByText('Revision Test')).toBeInTheDocument();
  });

  it('maintains chapter status through page navigation', async () => {
    // Mock progress with a chapter in revision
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
    
    (storage.getProgress as any).mockResolvedValue(mockProgress);
    
    render(<App />);
    
    // Navigate to home
    await userEvent.click(screen.getByText('Home'));
    
    // Verify chapter status is maintained
    const chapterElement = screen.getByText('Place Value').closest('div');
    expect(chapterElement).toHaveTextContent('In Revision');
  });

  it('saves progress after each question attempt', async () => {
    render(<App />);
    
    // Start first chapter
    await userEvent.click(screen.getByText('Place Value'));
    
    // Answer a question
    const options = screen.getAllByRole('button', { name: /Option [A-D]/ });
    await userEvent.click(options[0]);
    await userEvent.click(screen.getByText('Submit Answer'));
    
    // Verify progress was saved
    expect(storage.saveProgress).toHaveBeenCalled();
  });
});