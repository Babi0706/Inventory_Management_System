// Inventory Management Module
class InventoryManager {
    constructor() {
        this.items = [];
        this.categories = new Set();
        this.currentEditId = null;
        this.init();
    }

    async init() {
        await this.loadInventory();
        this.setupEventListeners();
        this.populateFilters();
    }

    setupEventListeners() {
        // Search and filter
        document.getElementById('searchInput').addEventListener('input', () => this.filterItems());
        document.getElementById('categoryFilter').addEventListener('change', () => this.filterItems());
        document.getElementById('stockFilter').addEventListener('change', () => this.filterItems());

        // Form submission
        document.getElementById('saveItemBtn').addEventListener('click', () => this.saveItem());
        document.getElementById('itemForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveItem();
        });

        // SKU validation
        document.getElementById('sku').addEventListener('blur', () => this.validateSKU());

        // Modal events
        document.getElementById('addItemModal').addEventListener('show.bs.modal', () => this.resetForm());
    }

    async loadInventory() {
        try {
            const { data, error } = await supabase
                .from(TABLES.inventory)
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;

            this.items = data || [];
            this.updateCategoriesSet();
            this.renderInventoryTable();
        } catch (error) {
            console.error('Error loading inventory:', error);
            authManager.showAlert('Error loading inventory: ' + error.message, 'danger');
        }
    }

    async saveItem() {
        if (!this.validateForm()) return;

        const formData = this.getFormData();
        const isEdit = this.currentEditId !== null;

        try {
            let result;
            if (isEdit) {
                result = await this.updateItem(this.currentEditId, formData);
            } else {
                result = await this.createItem(formData);
            }

            if (result.success) {
                await this.loadInventory();
                this.closeModal();
                authManager.showAlert(
                    `Item ${isEdit ? 'updated' : 'created'} successfully!`, 
                    'success'
                );

                // Log audit trail
                await this.logAudit(
                    isEdit ? 'UPDATE' : 'CREATE',
                    formData.product_name,
                    isEdit ? `Updated item: ${formData.product_name}` : `Created new item: ${formData.product_name}`
                );
            }
        } catch (error) {
            console.error('Error saving item:', error);
            authManager.showAlert('Error saving item: ' + error.message, 'danger');
        }
    }

    async createItem(itemData) {
        try {
            const { data, error } = await supabase
                .from(TABLES.inventory)
                .insert([{
                    ...itemData,
                    created_by: authManager.getCurrentUser().id,
                    created_at: new Date().toISOString()
                }])
                .select();

            if (error) throw error;
            return { success: true, data };
        } catch (error) {
            return { success: false, error };
        }
    }

    async updateItem(id, itemData) {
        try {
            const { data, error } = await supabase
                .from(TABLES.inventory)
                .update({
                    ...itemData,
                    updated_at: new Date().toISOString()
                })
                .eq('id', id)
                .select();

            if (error) throw error;
            return { success: true, data };
        } catch (error) {
            return { success: false, error };
        }
    }

    async deleteItem(id, itemName) {
        if (!confirm(`Are you sure you want to delete "${itemName}"?`)) return;

        try {
            const { error } = await supabase
                .from(TABLES.inventory)
                .delete()
                .eq('id', id);

            if (error) throw error;

            await this.loadInventory();
            authManager.showAlert('Item deleted successfully!', 'success');

            // Log audit trail
            await this.logAudit('DELETE', itemName, `Deleted item: ${itemName}`);
        } catch (error) {
            console.error('Error deleting item:', error);
            authManager.showAlert('Error deleting item: ' + error.message, 'danger');
        }
    }

    async validateSKU() {
        const skuInput = document.getElementById('sku');
        const sku = skuInput.value.trim();
        const skuError = document.getElementById('skuError');

        if (!sku) return;

        try {
            let query = supabase
                .from(TABLES.inventory)
                .select('id')
                .eq('sku', sku);

            // If editing, exclude current item
            if (this.currentEditId) {
                query = query.neq('id', this.currentEditId);
            }

            const { data, error } = await query;

            if (error) throw error;

            if (data && data.length > 0) {
                skuInput.classList.add('is-invalid');
                skuError.textContent = 'SKU already exists';
                return false;
            } else {
                skuInput.classList.remove('is-invalid');
                skuError.textContent = '';
                return true;
            }
        } catch (error) {
            console.error('Error validating SKU:', error);
            return false;
        }
    }

    validateForm() {
        const form = document.getElementById('itemForm');
        const inputs = form.querySelectorAll('input[required]');
        let isValid = true;

        inputs.forEach(input => {
            if (!input.value.trim()) {
                input.classList.add('is-invalid');
                isValid = false;
            } else {
                input.classList.remove('is-invalid');
            }
        });

        return isValid;
    }

    getFormData() {
        return {
            product_name: document.getElementById('productName').value.trim(),
            sku: document.getElementById('sku').value.trim().toUpperCase(),
            category: document.getElementById('category').value.trim(),
            quantity: parseInt(document.getElementById('quantity').value),
            price: parseFloat(document.getElementById('price').value),
            supplier: document.getElementById('supplier').value.trim(),
            location: document.getElementById('location').value.trim()
        };
    }

    editItem(id) {
        const item = this.items.find(i => i.id === id);
        if (!item) return;

        this.currentEditId = id;
        
        // Populate form
        document.getElementById('itemId').value = item.id;
        document.getElementById('productName').value = item.product_name;
        document.getElementById('sku').value = item.sku;
        document.getElementById('category').value = item.category;
        document.getElementById('quantity').value = item.quantity;
        document.getElementById('price').value = item.price;
        document.getElementById('supplier').value = item.supplier;
        document.getElementById('location').value = item.location;

        // Update modal title
        document.getElementById('modalTitle').textContent = 'Edit Item';

        // Show modal
        const modal = new bootstrap.Modal(document.getElementById('addItemModal'));
        modal.show();
    }

    resetForm() {
        this.currentEditId = null;
        document.getElementById('itemForm').reset();
        document.getElementById('modalTitle').textContent = 'Add New Item';
        
        // Clear validation states
        const inputs = document.querySelectorAll('.form-control');
        inputs.forEach(input => {
            input.classList.remove('is-invalid');
        });
    }

    closeModal() {
        const modal = bootstrap.Modal.getInstance(document.getElementById('addItemModal'));
        if (modal) modal.hide();
    }

    renderInventoryTable() {
        const tbody = document.getElementById('inventoryTableBody');
        if (tbody) {
            tbody.innerHTML = '';
            this.items.forEach(item => {
                const row = this.createTableRow(item);
                tbody.appendChild(row);
            });
        }
    }

    renderInventoryGrid() {
        const grid = document.getElementById('inventoryGrid');
        if (!grid) return;
        
        grid.innerHTML = '';
        
        if (this.items.length === 0) {
            grid.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-boxes"></i>
                    <h3>No items found</h3>
                    <p>Start by adding your first inventory item</p>
                    <button class="action-btn" data-bs-toggle="modal" data-bs-target="#addItemModal">
                        <i class="fas fa-plus"></i>
                        Add First Item
                    </button>
                </div>
            `;
            return;
        }

        this.items.forEach(item => {
            const card = this.createInventoryCard(item);
            grid.appendChild(card);
        });
    }

    createInventoryCard(item) {
        const card = document.createElement('div');
        const stockStatus = item.quantity === 0 ? 'out-of-stock' : 
                           item.quantity < APP_CONFIG.lowStockThreshold ? 'low-stock' : 'in-stock';
        
        const stockText = item.quantity === 0 ? 'Out of Stock' : 
                         item.quantity < APP_CONFIG.lowStockThreshold ? 'Low Stock' : 'In Stock';
        
        card.className = `inventory-card ${stockStatus}`;
        card.innerHTML = `
            <div class="card-header">
                <h3 class="card-title">${item.product_name}</h3>
                <span class="card-sku">${item.sku}</span>
            </div>
            <div class="card-info">
                <div class="info-item">
                    <span class="info-label">Category</span>
                    <span class="info-value">${item.category}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">Quantity</span>
                    <span class="info-value">${item.quantity}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">Price</span>
                    <span class="info-value">$${parseFloat(item.price).toFixed(2)}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">Status</span>
                    <span class="info-value">${stockText}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">Supplier</span>
                    <span class="info-value">${item.supplier}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">Location</span>
                    <span class="info-value">${item.location}</span>
                </div>
            </div>
            <div class="card-actions">
                <button class="btn-edit" onclick="inventoryManager.editItem(${item.id})">
                    <i class="fas fa-edit"></i> Edit
                </button>
                <button class="btn-delete" onclick="inventoryManager.deleteItem(${item.id}, '${item.product_name}')">
                    <i class="fas fa-trash"></i> Delete
                </button>
            </div>
        `;
        
        return card;
    }

    createTableRow(item) {
        const row = document.createElement('tr');
        
        const quantityClass = item.quantity === 0 ? 'status-out' : 
                             item.quantity < APP_CONFIG.lowStockThreshold ? 'status-low' : 'status-good';

        row.innerHTML = `
            <td>${item.sku}</td>
            <td>${item.product_name}</td>
            <td>${item.category}</td>
            <td class="${quantityClass}">${item.quantity}</td>
            <td>$${parseFloat(item.price).toFixed(2)}</td>
            <td>${item.supplier}</td>
            <td>${item.location}</td>
            <td class="action-buttons">
                <button class="btn btn-sm btn-outline-primary" onclick="inventoryManager.editItem(${item.id})">
                    Edit
                </button>
                <button class="btn btn-sm btn-outline-danger" onclick="inventoryManager.deleteItem(${item.id}, '${item.product_name}')">
                    Delete
                </button>
            </td>
        `;

        return row;
    }

    filterItems() {
        const searchTerm = document.getElementById('searchInput').value.toLowerCase();
        const categoryFilter = document.getElementById('categoryFilter').value;
        const stockFilter = document.getElementById('stockFilter').value;

        const filteredItems = this.items.filter(item => {
            const matchesSearch = item.product_name.toLowerCase().includes(searchTerm) ||
                                item.sku.toLowerCase().includes(searchTerm);
            
            const matchesCategory = !categoryFilter || item.category === categoryFilter;
            
            let matchesStock = true;
            if (stockFilter === 'low') {
                matchesStock = item.quantity > 0 && item.quantity < APP_CONFIG.lowStockThreshold;
            } else if (stockFilter === 'out') {
                matchesStock = item.quantity === 0;
            }

            return matchesSearch && matchesCategory && matchesStock;
        });

        this.renderFilteredItems(filteredItems);
    }

    renderFilteredItems(items) {
        const grid = document.getElementById('inventoryGrid');
        if (!grid) return;
        
        grid.innerHTML = '';
        
        if (items.length === 0) {
            grid.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-search"></i>
                    <h3>No items match your search</h3>
                    <p>Try adjusting your filters or search terms</p>
                </div>
            `;
            return;
        }

        items.forEach(item => {
            const card = this.createInventoryCard(item);
            grid.appendChild(card);
        });
    }

    updateCategoriesSet() {
        this.categories.clear();
        this.items.forEach(item => {
            this.categories.add(item.category);
        });
    }

    populateFilters() {
        const categoryFilter = document.getElementById('categoryFilter');
        categoryFilter.innerHTML = '<option value="">All Categories</option>';
        
        Array.from(this.categories).sort().forEach(category => {
            const option = document.createElement('option');
            option.value = category;
            option.textContent = category;
            categoryFilter.appendChild(option);
        });
    }

    async logAudit(action, itemName, details) {
        try {
            const { error } = await supabase
                .from(TABLES.audit_logs)
                .insert([{
                    user_id: authManager.getCurrentUser().id,
                    user_email: authManager.getCurrentUser().email,
                    action: action,
                    item_name: itemName,
                    details: details,
                    timestamp: new Date().toISOString()
                }]);

            if (error) throw error;
        } catch (error) {
            console.error('Error logging audit:', error);
        }
    }
}

// Initialize inventory manager
const inventoryManager = new InventoryManager();