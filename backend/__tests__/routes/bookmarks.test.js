const request = require('supertest');
const express = require('express');
const bookmarksRoutes = require('../../routes/bookmarks');
const fs = require('fs').promises;
const path = require('path');

// Mock fs module
jest.mock('fs', () => ({
  promises: {
    readFile: jest.fn(),
    writeFile: jest.fn(),
    mkdir: jest.fn(),
  },
}));

const app = express();
app.use(express.json());
app.use('/api/bookmarks', bookmarksRoutes);

describe('Bookmarks API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('GET /api/bookmarks should return bookmarks array', async () => {
    const mockBookmarks = { bookmarks: ['T001', 'T002'] };
    fs.readFile.mockResolvedValue(JSON.stringify(mockBookmarks));

    const response = await request(app)
      .get('/api/bookmarks')
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.bookmarks).toEqual(['T001', 'T002']);
  });

  test('POST /api/bookmarks/:id should add bookmark successfully', async () => {
    const mockBookmarks = { bookmarks: ['T001'] };
    fs.readFile.mockResolvedValue(JSON.stringify(mockBookmarks));
    fs.writeFile.mockResolvedValue();

    const response = await request(app)
      .post('/api/bookmarks/T002')
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe('Tender bookmarked successfully');
    expect(response.body.bookmarks).toContain('T002');
  });

  test('DELETE /api/bookmarks/:id should remove bookmark successfully', async () => {
    const mockBookmarks = { bookmarks: ['T001', 'T002'] };
    fs.readFile.mockResolvedValue(JSON.stringify(mockBookmarks));
    fs.writeFile.mockResolvedValue();

    const response = await request(app)
      .delete('/api/bookmarks/T001')
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe('Bookmark removed successfully');
    expect(response.body.bookmarks).not.toContain('T001');
  });
});

