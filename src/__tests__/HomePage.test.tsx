import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HomePage } from '../components/HomePage';
import { chapters } from '../data/chapters';
import { ChapterProgress, User } from '../types';

// Mock storage
vi.mock('../lib/storage', () => ({
  storage: {
    saveProgress: vi.fn(),
    getProgress: vi.fn()
  }
}));

// Mock user data
const mockUser: User = {
  id: 'test-user',
  email: 'test@example.com',
  preferredName: 'Test User'
};

// Mock progress data
const mockProgress: Record<number, ChapterProgress> = {
  1: {
    chapterId: 1,
    completed: 5,
    total: 5,
    score: 95,
    status: 'revision_inprogress',
    consecutiveHighScores: 3
  },
  2: {
    chapterId: 2,
    completed: 3,
    total: 3,
    score: 80,
    status: 'practice_inprogress',
    consecutiveHighScores: 0
  }
};

describe('HomePage', () => {
  const mockStartChapter = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    // Mock time to ensure consistent greeting
    vi.setSystemTime(new Date('2024-02-01T10:00:00'));
  });

  it('shows correct greeting based on time of day', () => {
    render(
      <HomePage
        chapters={chapters}
        progress={mockProgress}
        onStartChapter={mockStartChapter}
        user={mockUser}
        pendingRevisionChapters={[]}
      />
    );

    expect(screen.getByText(/Good morning/i)).toBeInTheDocument();
    expect(screen.getByText(/Test User/i)).toBeInTheDocument();
  });

  it('calculates and displays progress correctly', () => {
    render(
      <HomePage
        chapters={chapters}
        progress={mockProgress}
        onStartChapter={mockStartChapter}
        user={mockUser}
        pendingRevisionChapters={[]}
      />
    );

    // With 1 chapter in revision (100%) and 1 in practice (50%), total progress should be:
    // ((1 * 1.0) + (1 * 0.5)) / total_chapters * 100
    const expectedProgress = Math.round(((1 * 1.0 + 1 * 0.5) / chapters.length) * 100);
    expect(screen.getByText(`${expectedProgress}% complete`)).toBeInTheDocument();
  });

  it('displays chapters grouped by topics', () => {
    render(
      <HomePage
        chapters={chapters}
        progress={mockProgress}
        onStartChapter={mockStartChapter}
        user={mockUser}
        pendingRevisionChapters={[]}
      />
    );

    // Check if topics are displayed
    expect(screen.getByText('Number')).toBeInTheDocument();
    expect(screen.getByText('Operations')).toBeInTheDocument();
    expect(screen.getByText('Decimals')).toBeInTheDocument();

    // Check if chapters are displayed under their topics
    expect(screen.getByText('Place Value')).toBeInTheDocument();
    expect(screen.getByText('Order and Compare')).toBeInTheDocument();
  });

  it('shows correct status for chapters', () => {
    render(
      <HomePage
        chapters={chapters}
        progress={mockProgress}
        onStartChapter={mockStartChapter}
        user={mockUser}
        pendingRevisionChapters={[]}
      />
    );

    // Check for revision status
    expect(screen.getAllByText('In Revision')).toHaveLength(1);
    // Check for practice status
    expect(screen.getAllByText('In Practice')).toHaveLength(2); // One in practice + one new chapter
  });

  it('shows pending revision chapters', () => {
    render(
      <HomePage
        chapters={chapters}
        progress={mockProgress}
        onStartChapter={mockStartChapter}
        user={mockUser}
        pendingRevisionChapters={[1, 2]}
      />
    );

    expect(screen.getByText('2 chapters pending revision')).toBeInTheDocument();
  });

  it('filters chapters based on search', async () => {
    render(
      <HomePage
        chapters={chapters}
        progress={mockProgress}
        onStartChapter={mockStartChapter}
        user={mockUser}
        pendingRevisionChapters={[]}
      />
    );

    const searchInput = screen.getByPlaceholderText(/search topics or chapters/i);
    await userEvent.type(searchInput, 'Place Value');

    expect(screen.getByText('Place Value')).toBeInTheDocument();
    expect(screen.queryByText('Order and Compare')).not.toBeInTheDocument();
  });
});