import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FAQ } from '../components/FAQ';
import { storage } from '../lib/storage';

// Mock storage and window.confirm
vi.mock('../lib/storage', () => ({
  storage: {
    clear: vi.fn()
  }
}));

describe('FAQ Component', () => {
  const mockOnClose = vi.fn();
  const originalConfirm = window.confirm;
  const originalLocation = window.location;

  beforeEach(() => {
    vi.clearAllMocks();
    // Mock window.confirm
    window.confirm = vi.fn();
    // Mock window.location.reload
    delete window.location;
    window.location = { reload: vi.fn() } as any;
  });

  afterEach(() => {
    window.confirm = originalConfirm;
    window.location = originalLocation;
  });

  it('renders FAQ content correctly', () => {
    render(<FAQ onClose={mockOnClose} />);
    
    expect(screen.getByText('Frequently Asked Questions')).toBeInTheDocument();
    expect(screen.getByText('How does it work?')).toBeInTheDocument();
    expect(screen.getByText('Reset All Progress')).toBeInTheDocument();
  });

  it('calls onClose when close button is clicked', async () => {
    render(<FAQ onClose={mockOnClose} />);
    
    const closeButton = screen.getByRole('button', { name: /close/i });
    await userEvent.click(closeButton);
    
    expect(mockOnClose).toHaveBeenCalled();
  });

  it('shows confirmation dialog when reset button is clicked', async () => {
    render(<FAQ onClose={mockOnClose} />);
    
    const resetButton = screen.getByText('Reset All Progress');
    await userEvent.click(resetButton);
    
    expect(window.confirm).toHaveBeenCalledWith(
      'Are you sure you want to reset all progress? This cannot be undone.'
    );
  });

  it('clears storage and reloads page when reset is confirmed', async () => {
    (window.confirm as jest.Mock).mockReturnValue(true);
    
    render(<FAQ onClose={mockOnClose} />);
    
    const resetButton = screen.getByText('Reset All Progress');
    await userEvent.click(resetButton);
    
    expect(storage.clear).toHaveBeenCalled();
    expect(window.location.reload).toHaveBeenCalled();
  });

  it('does not clear storage or reload page when reset is cancelled', async () => {
    (window.confirm as jest.Mock).mockReturnValue(false);
    
    render(<FAQ onClose={mockOnClose} />);
    
    const resetButton = screen.getByText('Reset All Progress');
    await userEvent.click(resetButton);
    
    expect(storage.clear).not.toHaveBeenCalled();
    expect(window.location.reload).not.toHaveBeenCalled();
  });

  it('shows error message when reset fails', async () => {
    (window.confirm as jest.Mock).mockReturnValue(true);
    (storage.clear as jest.Mock).mockRejectedValue(new Error('Failed to clear'));
    const alertMock = vi.spyOn(window, 'alert').mockImplementation(() => {});
    
    render(<FAQ onClose={mockOnClose} />);
    
    const resetButton = screen.getByText('Reset All Progress');
    await userEvent.click(resetButton);
    
    expect(alertMock).toHaveBeenCalledWith('Failed to reset progress. Please try again.');
    alertMock.mockRestore();
  });
});