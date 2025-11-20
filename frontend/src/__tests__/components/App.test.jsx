import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../App';

describe('App Component', () => {
  test('should render app with header', () => {
    render(<App />);
    
    expect(screen.getByText(/GovEarner/i)).toBeInTheDocument();
    expect(screen.getByText(/rank government tenders by semantic similarity/i)).toBeInTheDocument();
  });

  test('should switch between tabs', async () => {
    const user = userEvent.setup();
    render(<App />);
    
    const tendersTab = screen.getByRole('button', { name: /top 10 tenders/i });
    await user.click(tendersTab);
    
    expect(tendersTab).toHaveClass('active');
  });

  test('should render upload tab by default', () => {
    render(<App />);
    
    const uploadTab = screen.getByRole('button', { name: /upload capability statement/i });
    expect(uploadTab).toHaveClass('active');
  });
});

