# Quick Setup Guide

## 1. Supabase Setup (5 minutes)

1. Go to [supabase.com](https://supabase.com) and create a free account
2. Create a new project
3. Wait for the project to be ready (2-3 minutes)
4. Go to **Settings** → **API** and copy:
   - Project URL
   - Anon public key

## 2. Database Setup (2 minutes)

1. In your Supabase project, go to **SQL Editor**
2. Copy the entire contents of `database-setup.sql`
3. Paste it in the SQL Editor and click **Run**
4. You should see "Success. No rows returned" message

## 3. Configure the App (1 minute)

1. Open `config.js` in a text editor
2. Replace the placeholder values:
   ```javascript
   const SUPABASE_CONFIG = {
       url: 'https://your-project-id.supabase.co', // Your Project URL
       anonKey: 'your-anon-key-here' // Your Anon Key
   };
   ```

## 4. Run the App (1 minute)

### Option A: Using Python (if you have Python installed)
```bash
python -m http.server 8000
```
Then open: http://localhost:8000

### Option B: Using Node.js (if you have Node.js installed)
```bash
npx serve .
```
Then open the URL shown in terminal

### Option C: Using any other web server
- XAMPP, WAMP, or any local server
- Just serve the files from this directory

## 5. First Login

1. Click "Don't have an account? Sign up"
2. Enter your email and password (minimum 6 characters)
3. Check your email for verification (if enabled in Supabase)
4. Login and start using the system!

## Troubleshooting

**CORS Error?** → Make sure you're using a web server, not opening the HTML file directly

**Can't connect to Supabase?** → Double-check your URL and API key in config.js

**Database errors?** → Make sure you ran the complete database-setup.sql script

## Test Data (Optional)

To add some sample inventory items, uncomment the INSERT statements at the bottom of `database-setup.sql` and run it again.

## Next Steps

- Add your first inventory item
- Explore the reports section
- Check the audit trail
- Export data to CSV

That's it! Your inventory management system is ready to use.