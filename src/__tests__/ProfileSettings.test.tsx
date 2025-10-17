import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProfileSettings } from '../components/ProfileSettings';
import { auth } from '../lib/auth';
import { User } from '../types';

// Mock auth module
vi.mock('../lib/auth', () => ({
  auth: {
    updatePreferredName: vi.fn()
  }
}));

describe('ProfileSettings', () => {
  const mockUser: User = {
    id: 'test-user',
    email: 'test@example.com',
    preferredName: 'Test User'
  };

  const mockOnClose = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('displays current preferred name', () => {
    render(<ProfileSettings user={mockUser} onClose={mockOnClose} />);
    
    const input = screen.getByLabelText(/preferred name/i) as HTMLInputElement;
    expect(input.value).toBe('Test User');
  });

  it('allows updating preferred name', async () => {
    (auth.updatePreferredName as any).mockResolvedValue({
      user: { ...mockUser, preferredName: 'New Name' }
    });

    render(<ProfileSettings user={mockUser} onClose={mockOnClose} />);
    
    const input = screen.getByLabelText(/preferred name/i);
    await userEvent.clear(input);
    await userEvent.type(input, 'New Name');
    
    const saveButton = screen.getByText(/save changes/i);
    await userEvent.click(saveButton);
    
    expect(auth.updatePreferredName).toHaveBeenCalledWith('New Name');
    expect(mockOnClose).toHaveBeenCalled();
  });

  it('shows error message on update failure', async () => {
    const errorMessage = 'Failed to update name';
    (auth.updatePreferredName as any).mockRejectedValue(new Error(errorMessage));

    render(<ProfileSettings user={mockUser} onClose={mockOnClose} />);
    
    const input = screen.getByLabelText(/preferred name/i);
    await userEvent.clear(input);
    await userEvent.type(input, 'New Name');
    
    const saveButton = screen.getByText(/save changes/i);
    await userEvent.click(saveButton);
    
    expect(screen.getByText(errorMessage)).toBeInTheDocument();
    expect(mockOnClose).not.toHaveBeenCalled();
  });

  it('disables save button while saving', async () => {
    // Create a promise that we can resolve manually
    let resolvePromise: (value: unknown) => void;
    const savePromise = new Promise((resolve) => {
      resolvePromise = resolve;
    });
    
    (auth.updatePreferredName as any).mockImplementation(() => savePromise);

    render(<ProfileSettings user={mockUser} onClose={mockOnClose} />);
    
    const input = screen.getByLabelText(/preferred name/i);
    await userEvent.clear(input);
    await userEvent.type(input, 'New Name');
    
    const saveButton = screen.getByText(/save changes/i);
    await userEvent.click(saveButton);
    
    // Button should be disabled and show loading state
    expect(saveButton).toBeDisabled();
    expect(screen.getByText('Saving...')).toBeInTheDocument();
    
    // Resolve the promise to complete the save
    resolvePromise!({});
  });

  it('closes modal when clicking cancel', async () => {
    render(<ProfileSettings user={mockUser} onClose={mockOnClose} />);
    
    const cancelButton = screen.getByText(/cancel/i);
    await userEvent.click(cancelButton);
    
    expect(mockOnClose).toHaveBeenCalled();
    expect(auth.updatePreferredName).not.toHaveBeenCalled();
  });
});