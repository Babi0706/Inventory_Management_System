// Optional Express.js server for advanced backend features
// This is not required for the basic Supabase setup but can be used for custom API endpoints

const express = require('express');
const cors = require('cors');
const path = require('path');
const rateLimit = require('express-rate-limit');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('.'));

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100 // limit each IP to 100 requests per windowMs
});
app.use('/api/', limiter);

// Serve static files
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/signup', (req, res) => {
    res.sendFile(path.join(__dirname, 'signup.html'));
});

// API Routes (optional - for custom backend logic)
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'OK', 
        timestamp: new Date().toISOString(),
        version: '1.0.0'
    });
});

// Custom inventory validation endpoint
app.post('/api/validate-sku', (req, res) => {
    const { sku } = req.body;
    
    // This would typically validate against your database
    // For now, just return a simple validation
    if (!sku || sku.length < 3) {
        return res.status(400).json({ 
            valid: false, 
            message: 'SKU must be at least 3 characters long' 
        });
    }
    
    res.json({ valid: true, message: 'SKU format is valid' });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Something went wrong!' });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ error: 'Route not found' });
});

// Start server
if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
        console.log('Note: This server is optional. The app works with just static files + Supabase.');
    });
}

module.exports = app;