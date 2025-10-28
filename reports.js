// Reports Module
class ReportsManager {
    constructor() {
        this.init();
    }

    init() {
        this.setupEventListeners();
    }

    setupEventListeners() {
        // Listen for section changes to update reports
        document.addEventListener('sectionChanged', (e) => {
            if (e.detail.section === 'reports') {
                this.generateReports();
            }
        });
    }

    async generateReports() {
        try {
            await this.updateDashboardStats();
            await this.generateStockReport();
        } catch (error) {
            console.error('Error generating reports:', error);
            authManager.showAlert('Error generating reports: ' + error.message, 'danger');
        }
    }

    async updateDashboardStats() {
        try {
            const { data: items, error } = await supabase
                .from(TABLES.inventory)
                .select('quantity, price');

            if (error) throw error;

            const totalItems = items.length;
            const lowStockItems = items.filter(item => 
                item.quantity > 0 && item.quantity < APP_CONFIG.lowStockThreshold
            ).length;
            const outOfStockItems = items.filter(item => item.quantity === 0).length;
            const totalValue = items.reduce((sum, item) => sum + (item.quantity * item.price), 0);

            // Update dashboard cards
            const totalItemsEl = document.getElementById('totalItems');
            const lowStockEl = document.getElementById('lowStockItems');
            const outOfStockEl = document.getElementById('outOfStockItems');
            const totalValueEl = document.getElementById('totalValue');
            
            if (totalItemsEl) totalItemsEl.textContent = totalItems;
            if (lowStockEl) lowStockEl.textContent = lowStockItems;
            if (outOfStockEl) outOfStockEl.textContent = outOfStockItems;
            if (totalValueEl) totalValueEl.textContent = `$${totalValue.toFixed(2)}`;

            // Update low stock list in reports
            this.updateLowStockList(items.filter(item => 
                item.quantity > 0 && item.quantity < APP_CONFIG.lowStockThreshold
            ));

        } catch (error) {
            console.error('Error updating dashboard stats:', error);
        }
    }

    updateLowStockList(lowStockItems) {
        const listEl = document.getElementById('lowStockList');
        if (!listEl) return;
        
        if (lowStockItems.length === 0) {
            listEl.innerHTML = '<p class="text-center text-muted">No low stock items</p>';
            return;
        }
        
        listEl.innerHTML = lowStockItems.map(item => `
            <div class="alert-item">
                <strong>${item.product_name}</strong><br>
                <small>SKU: ${item.sku} | Quantity: ${item.quantity}</small>
            </div>
        `).join('');
    }

    async generateStockReport() {
        try {
            const { data: items, error } = await supabase
                .from(TABLES.inventory)
                .select('*')
                .order('quantity', { ascending: true });

            if (error) throw error;

            this.renderStockReport(items);
        } catch (error) {
            console.error('Error generating stock report:', error);
        }
    }

    renderStockReport(items) {
        const reportsSection = document.getElementById('reportsSection');
        
        // Remove existing stock report if any
        const existingReport = document.getElementById('stockReport');
        if (existingReport) {
            existingReport.remove();
        }

        const reportHTML = `
            <div id="stockReport" class="mt-4">
                <div class="d-flex justify-content-between align-items-center mb-3">
                    <h4>Stock Status Report</h4>
                    <button class="btn btn-outline-primary btn-sm" onclick="reportsManager.exportReport()">
                        Export CSV
                    </button>
                </div>
                <div class="table-responsive">
                    <table class="table table-striped">
                        <thead>
                            <tr>
                                <th>SKU</th>
                                <th>Product Name</th>
                                <th>Category</th>
                                <th>Quantity</th>
                                <th>Status</th>
                                <th>Value</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${items.map(item => this.createReportRow(item)).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        reportsSection.insertAdjacentHTML('beforeend', reportHTML);
    }

    createReportRow(item) {
        const status = item.quantity === 0 ? 'Out of Stock' : 
                      item.quantity < APP_CONFIG.lowStockThreshold ? 'Low Stock' : 'In Stock';
        
        const statusClass = item.quantity === 0 ? 'status-out' : 
                           item.quantity < APP_CONFIG.lowStockThreshold ? 'status-low' : 'status-good';

        const totalValue = (item.quantity * item.price).toFixed(2);

        return `
            <tr>
                <td>${item.sku}</td>
                <td>${item.product_name}</td>
                <td>${item.category}</td>
                <td class="${statusClass}">${item.quantity}</td>
                <td class="${statusClass}">${status}</td>
                <td>$${totalValue}</td>
            </tr>
        `;
    }

    async exportReport() {
        try {
            const { data: items, error } = await supabase
                .from(TABLES.inventory)
                .select('*')
                .order('product_name', { ascending: true });

            if (error) throw error;

            const csvContent = this.generateCSV(items);
            this.downloadCSV(csvContent, 'inventory_report.csv');
            
            authManager.showAlert('Report exported successfully!', 'success');
        } catch (error) {
            console.error('Error exporting report:', error);
            authManager.showAlert('Error exporting report: ' + error.message, 'danger');
        }
    }

    generateCSV(items) {
        const headers = ['SKU', 'Product Name', 'Category', 'Quantity', 'Price', 'Supplier', 'Location', 'Total Value', 'Status'];
        const csvRows = [headers.join(',')];

        items.forEach(item => {
            const status = item.quantity === 0 ? 'Out of Stock' : 
                          item.quantity < APP_CONFIG.lowStockThreshold ? 'Low Stock' : 'In Stock';
            
            const totalValue = (item.quantity * item.price).toFixed(2);
            
            const row = [
                `"${item.sku}"`,
                `"${item.product_name}"`,
                `"${item.category}"`,
                item.quantity,
                item.price,
                `"${item.supplier}"`,
                `"${item.location}"`,
                totalValue,
                `"${status}"`
            ];
            
            csvRows.push(row.join(','));
        });

        return csvRows.join('\n');
    }

    downloadCSV(csvContent, filename) {
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        
        if (link.download !== undefined) {
            const url = URL.createObjectURL(blob);
            link.setAttribute('href', url);
            link.setAttribute('download', filename);
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    }

    async generateCategoryReport() {
        try {
            const { data: items, error } = await supabase
                .from(TABLES.inventory)
                .select('category, quantity, price');

            if (error) throw error;

            const categoryStats = {};
            
            items.forEach(item => {
                if (!categoryStats[item.category]) {
                    categoryStats[item.category] = {
                        totalItems: 0,
                        totalQuantity: 0,
                        totalValue: 0
                    };
                }
                
                categoryStats[item.category].totalItems++;
                categoryStats[item.category].totalQuantity += item.quantity;
                categoryStats[item.category].totalValue += (item.quantity * item.price);
            });

            return categoryStats;
        } catch (error) {
            console.error('Error generating category report:', error);
            return {};
        }
    }

    async generateSupplierReport() {
        try {
            const { data: items, error } = await supabase
                .from(TABLES.inventory)
                .select('supplier, quantity, price');

            if (error) throw error;

            const supplierStats = {};
            
            items.forEach(item => {
                if (!supplierStats[item.supplier]) {
                    supplierStats[item.supplier] = {
                        totalItems: 0,
                        totalQuantity: 0,
                        totalValue: 0
                    };
                }
                
                supplierStats[item.supplier].totalItems++;
                supplierStats[item.supplier].totalQuantity += item.quantity;
                supplierStats[item.supplier].totalValue += (item.quantity * item.price);
            });

            return supplierStats;
        } catch (error) {
            console.error('Error generating supplier report:', error);
            return {};
        }
    }
}

// Initialize reports manager
const reportsManager = new ReportsManager();