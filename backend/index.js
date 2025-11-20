const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const uploadRoutes = require('./routes/upload');
const tendersRoutes = require('./routes/tenders');
const bookmarksRoutes = require('./routes/bookmarks');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors("*"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/upload', uploadRoutes);
app.use('/api/tenders', tendersRoutes);
app.use('/api/bookmarks', bookmarksRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'GovEarner API is running' });
});

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});

