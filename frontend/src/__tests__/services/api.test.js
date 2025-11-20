import { describe, test, expect, vi, beforeEach } from 'vitest';
import {
  uploadCapabilityStatement,
  getTenders,
  getTenderById,
  getBookmarks,
  bookmarkTender,
  unbookmarkTender,
  compareTenders,
  exportTendersCSV,
  healthCheck,
} from '../../services/api';

// Mock fetch globally
global.fetch = vi.fn();

describe('API Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('uploadCapabilityStatement should upload file successfully', async () => {
    const mockFile = new File(['test content'], 'test.txt', { type: 'text/plain' });
    const mockResponse = { success: true, message: 'File uploaded successfully' };

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse,
    });

    const result = await uploadCapabilityStatement(mockFile);
    expect(result).toEqual(mockResponse);
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/upload'),
      expect.objectContaining({ method: 'POST' })
    );
  });

  test('getTenders should fetch tenders successfully', async () => {
    const mockTenders = {
      success: true,
      count: 10,
      tenders: [
        { id: 'T001', title: 'Test Tender', similarity: 85.5 },
      ],
    };

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockTenders,
    });

    const result = await getTenders();
    expect(result).toEqual(mockTenders);
  });

  test('getTenders should handle filters correctly', async () => {
    const mockTenders = { success: true, tenders: [] };

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockTenders,
    });

    await getTenders({ search: 'IT', minSimilarity: 50, sortBy: 'similarity' });
    const callArgs = global.fetch.mock.calls[0];
    expect(callArgs[0]).toContain('search=IT');
    expect(callArgs[0]).toContain('minSimilarity=50');
    expect(callArgs[0]).toContain('sortBy=similarity');
  });

  test('getTenderById should fetch tender details successfully', async () => {
    const mockTender = {
      success: true,
      tender: { id: 'T001', title: 'Test Tender', similarity: 85.5 },
    };

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockTender,
    });

    const result = await getTenderById('T001');
    expect(result).toEqual(mockTender);
  });

  test('getBookmarks should fetch bookmarks successfully', async () => {
    const mockBookmarks = { success: true, bookmarks: ['T001', 'T002'] };

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockBookmarks,
    });

    const result = await getBookmarks();
    expect(result).toEqual(mockBookmarks);
  });

  test('bookmarkTender should bookmark successfully', async () => {
    const mockResponse = { success: true, message: 'Tender bookmarked' };

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse,
    });

    const result = await bookmarkTender('T001');
    expect(result).toEqual(mockResponse);
  });

  test('unbookmarkTender should remove bookmark successfully', async () => {
    const mockResponse = { success: true, message: 'Bookmark removed' };

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse,
    });

    const result = await unbookmarkTender('T001');
    expect(result).toEqual(mockResponse);
  });

  test('compareTenders should compare tenders successfully', async () => {
    const mockComparison = {
      success: true,
      tenders: [
        { id: 'T001', similarity: 85.5 },
        { id: 'T002', similarity: 72.3 },
      ],
    };

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockComparison,
    });

    const result = await compareTenders(['T001', 'T002']);
    expect(result).toEqual(mockComparison);
  });

  test('exportTendersCSV should export CSV successfully', async () => {
    const mockBlob = new Blob(['csv,content'], { type: 'text/csv' });

    global.fetch.mockResolvedValueOnce({
      ok: true,
      blob: async () => mockBlob,
    });

    const result = await exportTendersCSV();
    expect(result).toBeInstanceOf(Blob);
  });

  test('healthCheck should return health status', async () => {
    const mockHealth = { status: 'ok', message: 'GovEarner API is running' };

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockHealth,
    });

    const result = await healthCheck();
    expect(result).toEqual(mockHealth);
  });
});

