# Inventory Management System

A complete inventory management system built with HTML, CSS, JavaScript, and Supabase as the backend database.

## Features

- **User Authentication**: Secure login/signup using Supabase Auth
- **Inventory Management**: Add, update, delete inventory items
- **Real-time Validation**: Prevent duplicate SKUs
- **Search & Filter**: Find items by name, SKU, category, or stock level
- **Reports**: Generate stock status reports and export to CSV
- **Audit Trail**: Track all user actions with timestamps
- **Responsive Design**: Works on desktop and mobile devices

## Project Structure

```
Inventory_Management_System/
├── index.html          # Main application HTML
├── styles.css          # Application styles
├── config.js           # Supabase configuration
├── auth.js             # Authentication module
├── inventory.js        # Inventory management module
├── reports.js          # Reports and analytics module
├── audit.js            # Audit trail module
├── app.js              # Main application controller
├── database-setup.sql  # Database schema and setup
└── README.md           # This file
```

## Setup Instructions

### 1. Supabase Setup

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to Settings > API to get your project URL and anon key
3. Go to SQL Editor and run the contents of `database-setup.sql`
4. Enable email authentication in Authentication > Settings

### 2. Configuration

1. Open `config.js`
2. Replace `YOUR_SUPABASE_URL` with your Supabase project URL
3. Replace `YOUR_SUPABASE_ANON_KEY` with your Supabase anon key

```javascript
const SUPABASE_CONFIG = {
    url: 'https://your-project.supabase.co',
    anonKey: 'your-anon-key-here'
};
```

### 3. Local Development

1. Serve the files using a local web server (required for CORS):
   ```bash
   # Using Python
   python -m http.server 8000
   
   # Using Node.js
   npx serve .
   
   # Using PHP
   php -S localhost:8000
   ```

2. Open your browser and navigate to `http://localhost:8000`

### 4. First Time Setup

1. Click "Don't have an account? Sign up" to create your first user
2. Check your email for verification (if email confirmation is enabled)
3. Login with your credentials
4. Start adding inventory items!

## Database Schema

### Tables

1. **users** - User profiles (extends auth.users)
   - id (UUID, Primary Key)
   - email (TEXT, Unique)
   - role (TEXT, Default: 'user')
   - created_at, updated_at (TIMESTAMP)

2. **inventory** - Inventory items
   - id (BIGSERIAL, Primary Key)
   - product_name (TEXT)
   - sku (TEXT, Unique)
   - category (TEXT)
   - quantity (INTEGER)
   - price (DECIMAL)
   - supplier (TEXT)
   - location (TEXT)
   - created_by (UUID, Foreign Key)
   - created_at, updated_at (TIMESTAMP)

3. **audit_logs** - Action tracking
   - id (BIGSERIAL, Primary Key)
   - user_id (UUID, Foreign Key)
   - user_email (TEXT)
   - action (TEXT)
   - item_name (TEXT)
   - details (TEXT)
   - timestamp (TIMESTAMP)

## User Flow

### Authentication Flow
1. User visits the application
2. If not authenticated, login form is displayed
3. User can login or signup
4. Upon successful authentication, dashboard is shown
5. User session is maintained across browser refreshes

### Inventory Management Flow
1. **Add Item**: Click "Add New Item" → Fill form → Save
2. **Edit Item**: Click "Edit" on any item → Modify fields → Save
3. **Delete Item**: Click "Delete" → Confirm deletion
4. **Search/Filter**: Use search box or filter dropdowns
5. All actions are logged in the audit trail

### Reports Flow
1. Navigate to "Reports" section
2. View dashboard statistics (total items, low stock, out of stock)
3. Review detailed stock status report
4. Export reports to CSV format

### Audit Trail Flow
1. Navigate to "Audit Trail" section
2. View chronological list of all user actions
3. Filter by action type or date range
4. Export audit logs for compliance

## Key Features Explained

### Real-time SKU Validation
- Prevents duplicate SKUs when adding/editing items
- Validates against existing inventory in real-time
- Shows immediate feedback to user

### Stock Status Indicators
- **Green**: Good stock (≥10 items)
- **Yellow**: Low stock (<10 items)
- **Red**: Out of stock (0 items)

### Responsive Design
- Mobile-first approach
- Bootstrap 5 for responsive grid
- Touch-friendly interface
- Optimized for various screen sizes

### Security Features
- Row Level Security (RLS) enabled
- User authentication required for all operations
- Secure API calls through Supabase
- Input validation and sanitization

## Future Improvements

### Immediate Enhancements
1. **Pagination**: Handle large inventory lists
2. **Advanced Search**: Full-text search across all fields
3. **Bulk Operations**: Import/export via CSV
4. **Image Upload**: Product images with Supabase Storage
5. **Barcode Scanner**: Mobile barcode scanning

### Advanced Features
1. **Multi-location Support**: Track inventory across locations
2. **Supplier Management**: Dedicated supplier profiles
3. **Purchase Orders**: Create and track orders
4. **Stock Alerts**: Email notifications for low stock
5. **Dashboard Analytics**: Charts and graphs

### Integration Ready
1. **ERP Integration**: APIs for external systems
2. **Accounting Software**: QuickBooks, Xero integration
3. **E-commerce**: Shopify, WooCommerce sync
4. **Warehouse Management**: Barcode/QR code support
5. **Mobile App**: React Native or Flutter app

## Troubleshooting

### Common Issues

1. **CORS Errors**: Make sure you're serving files through a web server, not opening HTML directly
2. **Supabase Connection**: Verify your URL and API key in config.js
3. **Database Errors**: Ensure database-setup.sql was run completely
4. **Authentication Issues**: Check if email confirmation is required in Supabase settings

### Performance Tips

1. **Large Datasets**: Implement pagination for >1000 items
2. **Search Performance**: Add database indexes for frequently searched fields
3. **Image Storage**: Use Supabase Storage for product images
4. **Caching**: Implement client-side caching for better performance

## Support

For issues and questions:
1. Check the browser console for error messages
2. Verify Supabase configuration and database setup
3. Ensure all required fields are properly filled
4. Check network connectivity and CORS settings

## License

This project is open source and available under the MIT License.