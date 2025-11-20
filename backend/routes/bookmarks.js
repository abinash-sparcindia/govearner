const express = require('express');
const path = require('path');
const fs = require('fs').promises;

const router = express.Router();
const bookmarksPath = path.join(__dirname, '../data/bookmarks.json');

/**
 * Helper function to read bookmarks file
 */
async function readBookmarks() {
    try {
        const data = await fs.readFile(bookmarksPath, 'utf-8');
        return JSON.parse(data);
    } catch (error) {
        // If file doesn't exist, return empty array
        if (error.code === 'ENOENT') {
            return { bookmarks: [] };
        }
        throw error;
    }
}

/**
 * Helper function to write bookmarks file
 */
async function writeBookmarks(data) {
    const dir = path.dirname(bookmarksPath);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(bookmarksPath, JSON.stringify(data, null, 2));
}

/**
 * GET /api/bookmarks
 * Get all bookmarked tender IDs
 */
router.get('/', async (req, res) => {
    try {
        const bookmarksData = await readBookmarks();
        res.json({
            success: true,
            bookmarks: bookmarksData.bookmarks || [],
        });
    } catch (error) {
        console.error('Error fetching bookmarks:', error);
        res.status(500).json({
            error: 'Failed to fetch bookmarks',
            message: error.message,
        });
    }
});

/**
 * POST /api/bookmarks/:id
 * Bookmark a tender
 */
router.post('/:id', async (req, res) => {
    try {
        const tenderId = req.params.id;
        const bookmarksData = await readBookmarks();
        const bookmarks = bookmarksData.bookmarks || [];

        if (!bookmarks.includes(tenderId)) {
            bookmarks.push(tenderId);
            await writeBookmarks({ bookmarks });
        }

        res.json({
            success: true,
            message: 'Tender bookmarked successfully',
            bookmarks: bookmarks,
        });
    } catch (error) {
        console.error('Error bookmarking tender:', error);
        res.status(500).json({
            error: 'Failed to bookmark tender',
            message: error.message,
        });
    }
});

/**
 * DELETE /api/bookmarks/:id
 * Remove bookmark from a tender
 */
router.delete('/:id', async (req, res) => {
    try {
        const tenderId = req.params.id;
        const bookmarksData = await readBookmarks();
        let bookmarks = bookmarksData.bookmarks || [];

        bookmarks = bookmarks.filter(id => id !== tenderId);
        await writeBookmarks({ bookmarks });

        res.json({
            success: true,
            message: 'Bookmark removed successfully',
            bookmarks: bookmarks,
        });
    } catch (error) {
        console.error('Error removing bookmark:', error);
        res.status(500).json({
            error: 'Failed to remove bookmark',
            message: error.message,
        });
    }
});

module.exports = router;

