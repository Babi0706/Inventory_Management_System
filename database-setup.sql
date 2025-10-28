-- Supabase Database Setup for Inventory Management System
-- Run these SQL commands in your Supabase SQL Editor

-- Create Users table (extends auth.users)
CREATE TABLE IF NOT EXISTS public.users (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    role TEXT DEFAULT 'user' CHECK (role IN ('admin', 'user')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create Inventory table
CREATE TABLE IF NOT EXISTS public.inventory (
    id BIGSERIAL PRIMARY KEY,
    product_name TEXT NOT NULL,
    sku TEXT UNIQUE NOT NULL,
    category TEXT NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
    price DECIMAL(10,2) NOT NULL CHECK (price >= 0),
    supplier TEXT NOT NULL,
    location TEXT NOT NULL,
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create Audit Logs table
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    user_email TEXT NOT NULL,
    action TEXT NOT NULL CHECK (action IN ('CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT')),
    item_name TEXT,
    details TEXT,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_inventory_sku ON public.inventory(sku);
CREATE INDEX IF NOT EXISTS idx_inventory_category ON public.inventory(category);
CREATE INDEX IF NOT EXISTS idx_inventory_quantity ON public.inventory(quantity);
CREATE INDEX IF NOT EXISTS idx_inventory_created_at ON public.inventory(created_at);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON public.audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON public.audit_logs(timestamp);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON public.audit_logs(action);

-- Enable Row Level Security (RLS)
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies for users table
CREATE POLICY "Users can view own profile" ON public.users
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.users
    FOR UPDATE USING (auth.uid() = id);

-- RLS Policies for inventory table
CREATE POLICY "Authenticated users can view inventory" ON public.inventory
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can insert inventory" ON public.inventory
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can update inventory" ON public.inventory
    FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can delete inventory" ON public.inventory
    FOR DELETE USING (auth.role() = 'authenticated');

-- RLS Policies for audit_logs table
CREATE POLICY "Authenticated users can view audit logs" ON public.audit_logs
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can insert audit logs" ON public.audit_logs
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers to automatically update updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON public.users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_inventory_updated_at BEFORE UPDATE ON public.inventory
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to automatically create user profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.users (id, email, role)
    VALUES (NEW.id, NEW.email, 'user');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to create user profile on signup
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Insert sample data (optional)
-- Uncomment the following lines to insert sample inventory data

/*
INSERT INTO public.inventory (product_name, sku, category, quantity, price, supplier, location, created_by) VALUES
('Laptop Dell XPS 13', 'DELL-XPS13-001', 'Electronics', 15, 999.99, 'Dell Inc.', 'Warehouse A', (SELECT id FROM auth.users LIMIT 1)),
('Office Chair Ergonomic', 'CHAIR-ERG-001', 'Furniture', 25, 299.99, 'Office Supplies Co.', 'Warehouse B', (SELECT id FROM auth.users LIMIT 1)),
('Wireless Mouse', 'MOUSE-WL-001', 'Electronics', 50, 29.99, 'Tech Accessories Ltd.', 'Warehouse A', (SELECT id FROM auth.users LIMIT 1)),
('Desk Lamp LED', 'LAMP-LED-001', 'Furniture', 8, 79.99, 'Lighting Solutions', 'Warehouse C', (SELECT id FROM auth.users LIMIT 1)),
('Notebook A4', 'NOTE-A4-001', 'Stationery', 100, 4.99, 'Paper Products Inc.', 'Warehouse D', (SELECT id FROM auth.users LIMIT 1));
*/

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;

-- Additional security: Create a function to validate SKU uniqueness
CREATE OR REPLACE FUNCTION validate_sku_unique(sku_value TEXT, item_id BIGINT DEFAULT NULL)
RETURNS BOOLEAN AS $$
BEGIN
    IF item_id IS NULL THEN
        -- For new items
        RETURN NOT EXISTS (SELECT 1 FROM public.inventory WHERE sku = sku_value);
    ELSE
        -- For updates
        RETURN NOT EXISTS (SELECT 1 FROM public.inventory WHERE sku = sku_value AND id != item_id);
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a view for inventory with calculated fields
CREATE OR REPLACE VIEW public.inventory_with_status AS
SELECT 
    *,
    CASE 
        WHEN quantity = 0 THEN 'Out of Stock'
        WHEN quantity < 10 THEN 'Low Stock'
        ELSE 'In Stock'
    END as stock_status,
    (quantity * price) as total_value
FROM public.inventory;

-- Grant access to the view
GRANT SELECT ON public.inventory_with_status TO anon, authenticated;