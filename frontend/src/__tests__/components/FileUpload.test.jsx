import { describe, test, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import FileUpload from '../../components/FileUpload';
import * as api from '../../services/api';

// Mock the API service
vi.mock('../../services/api');

describe('FileUpload Component', () => {
  const mockOnUploadSuccess = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('should render file upload form', () => {
    render(<FileUpload onUploadSuccess={mockOnUploadSuccess} />);
    
    expect(screen.getByText(/upload capability statement/i)).toBeInTheDocument();
    expect(screen.getByText(/upload your company's capability statement/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/choose file or drag it here/i)).toBeInTheDocument();
  });

  test('should handle file selection and upload successfully', async () => {
    const user = userEvent.setup();
    const mockFile = new File(['test content'], 'test.txt', { type: 'text/plain' });
    
    api.uploadCapabilityStatement.mockResolvedValueOnce({
      success: true,
      message: 'File uploaded successfully',
    });

    render(<FileUpload onUploadSuccess={mockOnUploadSuccess} />);
    
    const fileInput = document.getElementById('file-input');
    await user.upload(fileInput, mockFile);

    const uploadButton = screen.getByRole('button', { name: /upload & generate embedding/i });
    await user.click(uploadButton);

    await waitFor(() => {
      expect(api.uploadCapabilityStatement).toHaveBeenCalledWith(mockFile);
      expect(mockOnUploadSuccess).toHaveBeenCalled();
    });
  });
});

