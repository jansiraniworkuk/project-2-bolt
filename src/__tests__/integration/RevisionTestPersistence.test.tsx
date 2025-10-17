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

describe('Revision Test Persistence', () => {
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

  beforeEach(() => {
    vi.clearAllMocks();
    (storage.getProgress as jest.Mock).mockResolvedValue(mockProgress);
  });

  it('does not show revision test after refresh if chapters were already tested', async () => {
    // First render - no tested chapters
    (storage.getTestedChapters as jest.Mock).mockResolvedValue([]);
    
    const { unmount } = render(<App />);
    
    // Verify revision test appears initially
    expect(await screen.findByText('Revision Test')).toBeInTheDocument();
    
    // Complete the revision test
    const questions = screen.getAllByRole('button', { name: /Option [A-D]/ });
    for (let i = 0; i < questions.length; i += 4) {
      await userEvent.click(questions[i]);
      await userEvent.click(screen.getByText('Submit Answer'));
      if (i < questions.length - 4) {
        await userEvent.click(screen.getByText('Next'));
      } else {
        await userEvent.click(screen.getByText('Finish'));
      }
    }
    await userEvent.click(screen.getByText('Continue'));
    
    // Verify tested chapters were saved
    expect(storage.saveTestedChapters).toHaveBeenCalledWith([1, 2]);
    
    // Unmount and remount to simulate refresh
    unmount();
    
    // Second render - with tested chapters
    (storage.getTestedChapters as jest.Mock).mockResolvedValue([1, 2]);
    render(<App />);
    
    // Verify revision test does not appear
    await new Promise(resolve => setTimeout(resolve, 100)); // Wait for initial load
    expect(screen.queryByText('Revision Test')).not.toBeInTheDocument();
  });

  it('saves tested chapters after completing revision test', async () => {
    (storage.getTestedChapters as jest.Mock).mockResolvedValue([]);
    
    render(<App />);
    
    // Complete revision test
    const questions = screen.getAllByRole('button', { name: /Option [A-D]/ });
    for (let i = 0; i < questions.length; i += 4) {
      await userEvent.click(questions[i]);
      await userEvent.click(screen.getByText('Submit Answer'));
      if (i < questions.length - 4) {
        await userEvent.click(screen.getByText('Next'));
      } else {
        await userEvent.click(screen.getByText('Finish'));
      }
    }
    await userEvent.click(screen.getByText('Continue'));
    
    // Verify tested chapters were saved
    expect(storage.saveTestedChapters).toHaveBeenCalledWith([1, 2]);
  });

  it('loads tested chapters on initial render', async () => {
    // Mock some previously tested chapters
    (storage.getTestedChapters as jest.Mock).mockResolvedValue([1, 2]);
    
    render(<App />);
    
    // Verify revision test does not appear
    await new Promise(resolve => setTimeout(resolve, 100)); // Wait for initial load
    expect(screen.queryByText('Revision Test')).not.toBeInTheDocument();
  });

  it('maintains tested chapters state through multiple refreshes', async () => {
    // First render - no tested chapters
    (storage.getTestedChapters as jest.Mock).mockResolvedValue([]);
    
    const { unmount, rerender } = render(<App />);
    
    // Complete revision test
    const questions = screen.getAllByRole('button', { name: /Option [A-D]/ });
    for (let i = 0; i < questions.length; i += 4) {
      await userEvent.click(questions[i]);
      await userEvent.click(screen.getByText('Submit Answer'));
      if (i < questions.length - 4) {
        await userEvent.click(screen.getByText('Next'));
      } else {
        await userEvent.click(screen.getByText('Finish'));
      }
    }
    await userEvent.click(screen.getByText('Continue'));
    
    // First refresh
    unmount();
    (storage.getTestedChapters as jest.Mock).mockResolvedValue([1, 2]);
    render(<App />);
    
    // Verify revision test doesn't appear
    await new Promise(resolve => setTimeout(resolve, 100));
    expect(screen.queryByText('Revision Test')).not.toBeInTheDocument();
    
    // Second refresh
    unmount();
    render(<App />);
    
    // Verify revision test still doesn't appear
    await new Promise(resolve => setTimeout(resolve, 100));
    expect(screen.queryByText('Revision Test')).not.toBeInTheDocument();
  });

  it('correctly handles multiple revision tests', async () => {
    // Start with chapters 1 and 2 tested
    (storage.getTestedChapters as jest.Mock).mockResolvedValue([1, 2]);
    
    // Mock progress with chapters 3 and 4 in revision
    const newMockProgress = {
      ...mockProgress,
      3: {
        chapterId: 3,
        completed: 5,
        total: 5,
        score: 95,
        status: 'in_revision',
        consecutiveHighScores: 3
      },
      4: {
        chapterId: 4,
        completed: 5,
        total: 5,
        score: 95,
        status: 'in_revision',
        consecutiveHighScores: 3
      }
    };
    (storage.getProgress as jest.Mock).mockResolvedValue(newMockProgress);
    
    const { unmount } = render(<App />);
    
    // Verify new revision test appears
    expect(await screen.findByText('Revision Test')).toBeInTheDocument();
    
    // Complete the new revision test
    const questions = screen.getAllByRole('button', { name: /Option [A-D]/ });
    for (let i = 0; i < questions.length; i += 4) {
      await userEvent.click(questions[i]);
      await userEvent.click(screen.getByText('Submit Answer'));
      if (i < questions.length - 4) {
        await userEvent.click(screen.getByText('Next'));
      } else {
        await userEvent.click(screen.getByText('Finish'));
      }
    }
    await userEvent.click(screen.getByText('Continue'));
    
    // Verify all chapters are now marked as tested
    expect(storage.saveTestedChapters).toHaveBeenCalledWith([1, 2, 3, 4]);
    
    // Refresh the page
    unmount();
    (storage.getTestedChapters as jest.Mock).mockResolvedValue([1, 2, 3, 4]);
    render(<App />);
    
    // Verify no revision test appears
    await new Promise(resolve => setTimeout(resolve, 100));
    expect(screen.queryByText('Revision Test')).not.toBeInTheDocument();
  });
});