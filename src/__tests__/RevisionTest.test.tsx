import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RevisionTest } from '../components/RevisionTest';
import { RevisionTestType } from '../types';

describe('RevisionTest', () => {
  const mockTest: RevisionTestType = {
    id: 'test-1',
    chapters: [1, 2],
    questions: [
      {
        id: '1.1',
        chapterId: 1,
        question: 'What is 2 + 2?',
        options: ['3', '4', '5', '6'],
        correctAnswer: '4',
        explanation: 'Basic addition',
        difficulty: 'basic'
      },
      {
        id: '2.1',
        chapterId: 2,
        question: 'What is 3 × 3?',
        options: ['6', '9', '12', '15'],
        correctAnswer: '9',
        explanation: 'Basic multiplication',
        difficulty: 'intermediate'
      }
    ],
    createdAt: new Date(),
    config: {
      questionsPerChapter: 1,
      difficultyDistribution: {
        basic: 0.4,
        intermediate: 0.4,
        advanced: 0.2
      },
      timePerQuestion: 120
    },
    completed: false
  };

  const mockOnComplete = vi.fn();

  it('calculates and displays score correctly', async () => {
    render(<RevisionTest test={mockTest} onComplete={mockOnComplete} />);

    // Complete test with all correct answers
    for (const answer of ['4', '9']) {
      await userEvent.click(screen.getByText(answer));
      await userEvent.click(screen.getByText('Submit Answer'));
      
      const nextButton = screen.getByText(answer === '4' ? 'Next' : 'Finish');
      await userEvent.click(nextButton);
    }

    // Verify score display
    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(screen.getByText(/2 out of 2 questions correct/)).toBeInTheDocument();
  });

  it('shows appropriate feedback message based on score', async () => {
    render(<RevisionTest test={mockTest} onComplete={mockOnComplete} />);

    // Complete test with one correct answer
    await userEvent.click(screen.getByText('4')); // Correct
    await userEvent.click(screen.getByText('Submit Answer'));
    await userEvent.click(screen.getByText('Next'));
    
    await userEvent.click(screen.getByText('6')); // Incorrect
    await userEvent.click(screen.getByText('Submit Answer'));
    await userEvent.click(screen.getByText('Finish'));

    // Verify feedback message
    expect(screen.getByText('50%')).toBeInTheDocument();
    expect(screen.getByText(/1 out of 2 questions correct/)).toBeInTheDocument();
    expect(screen.getByText('Keep practicing to improve!')).toBeInTheDocument();
  });

  it('calls onComplete with correct score and answers', async () => {
    render(<RevisionTest test={mockTest} onComplete={mockOnComplete} />);

    // Complete test
    await userEvent.click(screen.getByText('4'));
    await userEvent.click(screen.getByText('Submit Answer'));
    await userEvent.click(screen.getByText('Next'));
    await userEvent.click(screen.getByText('9'));
    await userEvent.click(screen.getByText('Submit Answer'));
    await userEvent.click(screen.getByText('Finish'));

    // Click continue
    await userEvent.click(screen.getByText('Continue'));

    // Verify onComplete was called with correct data
    expect(mockOnComplete).toHaveBeenCalledWith({
      score: 100,
      answers: {
        '1.1': '4',
        '2.1': '9'
      }
    });
  });

  it('shows trophy icon on completion screen', async () => {
    render(<RevisionTest test={mockTest} onComplete={mockOnComplete} />);

    // Complete test
    await userEvent.click(screen.getByText('4'));
    await userEvent.click(screen.getByText('Submit Answer'));
    await userEvent.click(screen.getByText('Next'));
    await userEvent.click(screen.getByText('9'));
    await userEvent.click(screen.getByText('Submit Answer'));
    await userEvent.click(screen.getByText('Finish'));

    // Verify trophy icon is present
    expect(screen.getByTestId('trophy-icon')).toBeInTheDocument();
  });

  it('shows all questions and answers on completion screen', async () => {
    render(<RevisionTest test={mockTest} onComplete={mockOnComplete} />);

    // Complete test
    await userEvent.click(screen.getByText('4'));
    await userEvent.click(screen.getByText('Submit Answer'));
    await userEvent.click(screen.getByText('Next'));
    await userEvent.click(screen.getByText('9'));
    await userEvent.click(screen.getByText('Submit Answer'));
    await userEvent.click(screen.getByText('Finish'));

    // Verify all questions and answers are shown
    expect(screen.getByText('What is 2 + 2?')).toBeInTheDocument();
    expect(screen.getByText('What is 3 × 3?')).toBeInTheDocument();
    expect(screen.getAllByText(/Your answer:/).length).toBe(2);
  });
});