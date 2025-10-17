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

describe('Revision Test Trigger', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (storage.getTestedChapters as jest.Mock).mockResolvedValue([]);
  });

  it('shows revision test when chapters 1 and 2 are in revision', async () => {
    // Mock progress with both chapters in revision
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
    expect(await screen.findByText('Revision Test')).toBeInTheDocument();
  });

  it('does not show revision test when chapters are not consecutive', async () => {
    // Mock progress with non-consecutive chapters in revision
    const mockProgress: Record<number, ChapterProgress> = {
      1: {
        chapterId: 1,
        completed: 5,
        total: 5,
        score: 95,
        status: 'in_revision',
        consecutiveHighScores: 3
      },
      3: { // Chapter 3 instead of 2
        chapterId: 3,
        completed: 5,
        total: 5,
        score: 95,
        status: 'in_revision',
        consecutiveHighScores: 3
      }
    };
    (storage.getProgress as jest.Mock).mockResolvedValue(mockProgress);

    render(<App />);

    // Verify revision test is not shown
    expect(screen.queryByText('Revision Test')).not.toBeInTheDocument();
  });

  it('does not show revision test for already tested chapters', async () => {
    // Mock progress with both chapters in revision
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
    // Mark chapters as already tested
    (storage.getTestedChapters as jest.Mock).mockResolvedValue([1, 2]);

    render(<App />);

    // Verify revision test is not shown
    expect(screen.queryByText('Revision Test')).not.toBeInTheDocument();
  });
});