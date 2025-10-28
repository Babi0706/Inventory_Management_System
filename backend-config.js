// Backend Configuration for Inventory Management System
// This file contains server-side configuration and utilities

const config = {
    // Supabase Configuration
    supabase: {
        url: 'YOUR_SUPABASE_URL',
        anonKey: 'YOUR_SUPABASE_ANON_KEY',
        serviceRoleKey: 'YOUR_SUPABASE_SERVICE_ROLE_KEY'
    },

    // Database Configuration
    database: {
        host: 'db.your-project.supabase.co',
        port: 5432,
        name: 'postgres',
        user: 'postgres',
        password: 'YOUR_DB_PASSWORD'
    },

    // Application Configuration
    app: {
        name: 'Inventory Management System',
        version: '1.0.0',
        port: 3000,
        nodeEnv: 'development'
    },

    // Security Configuration
    security: {
        jwtSecret: 'your-jwt-secret-key-here',
        bcryptRounds: 12
    },

    // File Upload Configuration
    upload: {
        maxFileSize: 5242880, // 5MB
        allowedTypes: ['image/jpeg', 'image/png', 'image/gif']
    },

    // Rate Limiting
    rateLimit: {
        windowMs: 15 * 60 * 1000, // 15 minutes
        maxRequests: 100
    },

    // API Endpoints
    api: {
        baseUrl: '/api/v1',
        endpoints: {
            auth: '/auth',
            inventory: '/inventory',
            reports: '/reports',
            audit: '/audit'
        }
    }
};

// Export for Node.js environments
if (typeof module !== 'undefined' && module.exports) {
    module.exports = config;
}

// Export for browser environments
if (typeof window !== 'undefined') {
    window.backendConfig = config;
}