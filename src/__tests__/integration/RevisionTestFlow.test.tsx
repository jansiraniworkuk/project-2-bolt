import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../App';
import { auth } from '../../lib/auth';
import { storage } from '../../lib/storage';
import { chapters } from '../../data/chapters';

// Mock auth and storage modules
vi.mock('../../lib/auth', () => ({
  auth: {
    getSession: vi.fn(),
    onAuthStateChange: vi.fn(),
    signOut: vi.fn()
  }
}));

vi.mock('../../lib/storage', () => ({
  storage: {
    saveProgress: vi.fn(),
    getProgress: vi.fn(() => ({})),
    saveUser: vi.fn(),
    getUser: vi.fn(),
    saveQuestionHistory: vi.fn(),
    getQuestionHistory: vi.fn(() => new Map()),
    clear: vi.fn()
  }
}));

describe('Revision Test Flow Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    
    // Mock authenticated user
    (auth.getSession as any).mockResolvedValue({
      user: { id: 'test-user', email: 'test@example.com' }
    });
    (auth.onAuthStateChange as any).mockImplementation((callback) => {
      callback({ id: 'test-user', email: 'test@example.com' });
      return () => {};
    });
  });

  const completeChapterWithHighScore = async (chapterIndex: number) => {
    // Start chapter practice
    const chapterTitle = chapters[chapterIndex].title;
    const chapterElement = screen.getByText(chapterTitle);
    await userEvent.click(chapterElement);

    // Complete 3 tests with high scores
    for (let test = 0; test < 3; test++) {
      // Answer all questions correctly
      for (let q = 0; q < 2; q++) {
        const options = screen.getAllByRole('button', { name: /Option [A-D]/ });
        await userEvent.click(options[0]);
        await userEvent.click(screen.getByText('Submit Answer'));
        
        // Verify answer feedback is shown
        expect(screen.getByText(/This is a sample explanation/)).toBeInTheDocument();
        
        if (q < 1) {
          await userEvent.click(screen.getByText('Next Question'));
        }
      }

      if (test < 2) {
        await userEvent.click(screen.getByText('Continue practice'));
      }
    }
  };

  it('shows practice questions after completing revision test', async () => {
    render(<App />);

    // Complete first two chapters with high scores
    await completeChapterWithHighScore(0);
    await userEvent.click(screen.getByText('Home'));
    await completeChapterWithHighScore(1);

    // Verify revision test appears
    expect(screen.getByText('Revision Test')).toBeInTheDocument();

    // Complete revision test
    const questions = screen.getAllByRole('button', { name: /Option [A-D]/ });
    for (let i = 0; i < questions.length; i += 4) {
      await userEvent.click(questions[i]);
      await userEvent.click(screen.getByText(i < questions.length - 4 ? 'Next' : 'Finish'));
    }

    // Verify next chapter's practice questions are shown
    expect(screen.getByText(chapters[2].title)).toBeInTheDocument();
    expect(screen.getByText('Question 1 of')).toBeInTheDocument();

    // Verify answer feedback is shown for new chapter
    const options = screen.getAllByRole('button', { name: /Option [A-D]/ });
    await userEvent.click(options[0]);
    await userEvent.click(screen.getByText('Submit Answer'));
    expect(screen.getByText(/This is a sample explanation/)).toBeInTheDocument();
  });

  it('shows answer feedback during practice', async () => {
    render(<App />);

    // Start practice for first chapter
    const chapterTitle = screen.getByText(chapters[0].title);
    await userEvent.click(chapterTitle);

    // Answer a question
    const options = screen.getAllByRole('button', { name: /Option [A-D]/ });
    await userEvent.click(options[0]);
    await userEvent.click(screen.getByText('Submit Answer'));

    // Verify feedback is shown
    expect(screen.getByText(/This is a sample explanation/)).toBeInTheDocument();
  });
});