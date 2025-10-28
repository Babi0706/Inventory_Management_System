// Supabase Configuration
// Replace these with your actual Supabase project credentials

const SUPABASE_CONFIG = {
    url: 'https://czvgnlgbgdzpwdqttsgc.supabase.co',
    anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN6dmdubGdiZ2R6cHdkcXR0c2djIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE1NzU2NjIsImV4cCI6MjA3NzE1MTY2Mn0.EnrPRd6w7vsKPktoReU-zYVsnNqrardkaVa99iqqbuk'
};

// Initialize Supabase client
const { createClient } = supabase;
const supabaseClient = createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.anonKey);

// Application Configuration
const APP_CONFIG = {
    lowStockThreshold: 10,
    itemsPerPage: 20,
    maxFileSize: 5 * 1024 * 1024, // 5MB
    allowedImageTypes: ['image/jpeg', 'image/png', 'image/gif'],
    dateFormat: 'YYYY-MM-DD HH:mm:ss'
};

// Table names
const TABLES = {
    inventory: 'inventory',
    audit_logs: 'audit_logs',
    users: 'users'
};

// Make supabase client globally available
window.supabase = supabaseClient;

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { SUPABASE_CONFIG, APP_CONFIG, TABLES, supabase: supabaseClient };
}