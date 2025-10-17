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
    clear: vi.fn()
  }
}));

describe('Reset Progress Integration', () => {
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
      completed: 3,
      total: 3,
      score: 85,
      status: 'practice_inprogress',
      consecutiveHighScores: 0
    }
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (storage.getProgress as jest.Mock).mockResolvedValue(mockProgress);
    (storage.getTestedChapters as jest.Mock).mockResolvedValue([1]);
    window.confirm = vi.fn();
    delete window.location;
    window.location = { reload: vi.fn() } as any;
  });

  it('resets all progress when using the reset button', async () => {
    (window.confirm as jest.Mock).mockReturnValue(true);
    
    render(<App />);
    
    // Open FAQ
    const faqButton = screen.getByRole('button', { name: /FAQ/i });
    await userEvent.click(faqButton);
    
    // Click reset button
    const resetButton = screen.getByText('Reset All Progress');
    await userEvent.click(resetButton);
    
    // Verify storage was cleared
    expect(storage.clear).toHaveBeenCalled();
    expect(window.location.reload).toHaveBeenCalled();
  });

  it('maintains progress when reset is cancelled', async () => {
    (window.confirm as jest.Mock).mockReturnValue(false);
    
    render(<App />);
    
    // Open FAQ
    const faqButton = screen.getByRole('button', { name: /FAQ/i });
    await userEvent.click(faqButton);
    
    // Click reset button
    const resetButton = screen.getByText('Reset All Progress');
    await userEvent.click(resetButton);
    
    // Verify storage was not cleared
    expect(storage.clear).not.toHaveBeenCalled();
    expect(window.location.reload).not.toHaveBeenCalled();
    
    // Verify progress is still shown
    expect(screen.getByText('95%')).toBeInTheDocument();
  });

  it('shows error message when reset fails', async () => {
    (window.confirm as jest.Mock).mockReturnValue(true);
    (storage.clear as jest.Mock).mockRejectedValue(new Error('Failed to clear'));
    const alertMock = vi.spyOn(window, 'alert').mockImplementation(() => {});
    
    render(<App />);
    
    // Open FAQ
    const faqButton = screen.getByRole('button', { name: /FAQ/i });
    await userEvent.click(faqButton);
    
    // Click reset button
    const resetButton = screen.getByText('Reset All Progress');
    await userEvent.click(resetButton);
    
    // Verify error handling
    expect(alertMock).toHaveBeenCalledWith('Failed to reset progress. Please try again.');
    expect(window.location.reload).not.toHaveBeenCalled();
    
    alertMock.mockRestore();
  });

  it('clears all storage types when resetting', async () => {
    (window.confirm as jest.Mock).mockReturnValue(true);
    
    render(<App />);
    
    // Open FAQ
    const faqButton = screen.getByRole('button', { name: /FAQ/i });
    await userEvent.click(faqButton);
    
    // Click reset button
    const resetButton = screen.getByText('Reset All Progress');
    await userEvent.click(resetButton);
    
    // Verify all storage was cleared
    expect(storage.clear).toHaveBeenCalled();
    
    // After reload, verify initial state
    (storage.getProgress as jest.Mock).mockResolvedValue({});
    (storage.getTestedChapters as jest.Mock).mockResolvedValue([]);
    
    render(<App />);
    expect(screen.getByText('0% complete')).toBeInTheDocument();
  });
});