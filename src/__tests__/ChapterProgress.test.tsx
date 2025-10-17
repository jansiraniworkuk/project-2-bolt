import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { auth } from '../lib/auth';
import { storage } from '../lib/storage';
import { ChapterProgress } from '../types';

// Mock auth and storage
vi.mock('../lib/auth', () => ({
  auth: {
    getSession: vi.fn(),
    onAuthStateChange: vi.fn(),
    signOut: vi.fn()
  }
}));

vi.mock('../lib/storage', () => ({
  storage: {
    saveProgress: vi.fn(),
    getProgress: vi.fn(),
    saveUser: vi.fn(),
    getUser: vi.fn(),
    clear: vi.fn()
  }
}));

describe('Chapter Progress Status', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    
    // Mock authenticated user
    (auth.getSession as any).mockResolvedValue({
      user: { id: 'test-user', email: 'test@example.com' }
    });

    // Mock auth state change
    (auth.onAuthStateChange as any).mockImplementation((callback) => {
      callback({ id: 'test-user', email: 'test@example.com' });
      return () => {};
    });

    // Default empty progress
    (storage.getProgress as any).mockResolvedValue({});
  });

  it('shows correct initial status for new chapters', async () => {
    render(<App />);
    
    // Wait for the home page to load
    await screen.findByText('Your Progress');
    
    // Check that new chapters show "In Practice"
    const practiceStatuses = await screen.findAllByText('In Practice');
    expect(practiceStatuses.length).toBeGreaterThan(0);
  });

  it('updates status to In Revision after completing practice tests', async () => {
    // Mock initial progress
    const mockProgress: Record<number, ChapterProgress> = {
      1: {
        chapterId: 1,
        completed: 0,
        total: 0,
        score: 0,
        status: 'practice_inprogress',
        consecutiveHighScores: 0
      }
    };
    
    (storage.getProgress as any).mockResolvedValue(mockProgress);
    
    render(<App />);
    
    // Wait for the home page to load
    await screen.findByText('Your Progress');
    
    // Start practice for first chapter
    const chapterTitle = screen.getByText('Place Value');
    await userEvent.click(chapterTitle);
    
    // Complete three tests with high scores
    for (let test = 0; test < 3; test++) {
      // Answer questions correctly
      const options = screen.getAllByRole('button', { name: /Option [A-D]/ });
      await userEvent.click(options[0]); // Select first option
      await userEvent.click(screen.getByText('Submit Answer'));
      
      if (test < 2) {
        await userEvent.click(screen.getByText('Next Question'));
        await userEvent.click(screen.getByText('Continue practice'));
      }
    }
    
    // Verify the chapter status changed to "In Revision"
    expect(screen.getByText('In Revision')).toBeInTheDocument();
  });

  it('maintains practice status when scores are not high enough', async () => {
    // Mock initial progress with some completed tests
    const mockProgress: Record<number, ChapterProgress> = {
      1: {
        chapterId: 1,
        completed: 2,
        total: 2,
        score: 70, // Not high enough for revision
        status: 'practice_inprogress',
        consecutiveHighScores: 0
      }
    };
    
    (storage.getProgress as any).mockResolvedValue(mockProgress);
    
    render(<App />);
    
    // Wait for the home page to load
    await screen.findByText('Your Progress');
    
    // Verify the chapter still shows "In Practice"
    const practiceStatus = screen.getByText('In Practice');
    expect(practiceStatus).toBeInTheDocument();
  });

  it('shows correct status for chapters in revision', async () => {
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
    
    // Wait for the home page to load
    await screen.findByText('Your Progress');
    
    // Verify the chapter shows "In Revision"
    const revisionStatus = screen.getByText('In Revision');
    expect(revisionStatus).toBeInTheDocument();
  });

  it('resets consecutive high scores when score is below threshold', async () => {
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
    
    // Wait for the home page to load
    await screen.findByText('Your Progress');
    
    // Start practice
    const chapterTitle = screen.getByText('Place Value');
    await userEvent.click(chapterTitle);
    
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
});