// Audit Trail Module
class AuditManager {
    constructor() {
        this.auditLogs = [];
        this.init();
    }

    init() {
        this.setupEventListeners();
    }

    setupEventListeners() {
        // Listen for section changes to load audit logs
        document.addEventListener('sectionChanged', (e) => {
            if (e.detail.section === 'audit') {
                this.loadAuditLogs();
            }
        });
    }

    async loadAuditLogs() {
        try {
            const { data, error } = await supabase
                .from(TABLES.audit_logs)
                .select('*')
                .order('timestamp', { ascending: false })
                .limit(100); // Limit to last 100 entries

            if (error) throw error;

            this.auditLogs = data || [];
            this.renderAuditTable();
        } catch (error) {
            console.error('Error loading audit logs:', error);
            authManager.showAlert('Error loading audit logs: ' + error.message, 'danger');
        }
    }

    renderAuditTable() {
        const timeline = document.getElementById('auditTimeline');
        if (!timeline) return;
        
        timeline.innerHTML = '';

        if (this.auditLogs.length === 0) {
            timeline.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-history"></i>
                    <h3>No audit logs found</h3>
                    <p>System activities will appear here</p>
                </div>
            `;
            return;
        }

        this.auditLogs.forEach(log => {
            const entry = this.createAuditEntry(log);
            timeline.appendChild(entry);
        });
    }

    createAuditEntry(log) {
        const entry = document.createElement('div');
        entry.className = 'audit-entry';
        
        const timestamp = new Date(log.timestamp).toLocaleString();
        const actionClass = this.getActionClass(log.action).replace('bg-', '').replace(' text-dark', '');
        
        entry.innerHTML = `
            <div class="audit-header">
                <div>
                    <span class="audit-action ${actionClass}">${log.action}</span>
                    <strong>${log.item_name || 'System'}</strong>
                </div>
                <span class="audit-time">${timestamp}</span>
            </div>
            <p class="mb-0">${log.details}</p>
            <small class="text-muted">by ${log.user_email}</small>
        `;
        
        return entry;
    }

    createAuditRow(log) {
        const row = document.createElement('tr');
        
        const timestamp = new Date(log.timestamp).toLocaleString();
        const actionClass = this.getActionClass(log.action);

        row.innerHTML = `
            <td>${timestamp}</td>
            <td>${log.user_email}</td>
            <td><span class="badge ${actionClass}">${log.action}</span></td>
            <td>${log.item_name || 'N/A'}</td>
            <td>${log.details}</td>
        `;

        return row;
    }

    getActionClass(action) {
        switch (action) {
            case 'CREATE':
                return 'create';
            case 'UPDATE':
                return 'update';
            case 'DELETE':
                return 'delete';
            case 'LOGIN':
                return 'bg-info';
            case 'LOGOUT':
                return 'bg-secondary';
            default:
                return 'bg-primary';
        }
    }

    async logAction(action, itemName = null, details = '') {
        try {
            const user = authManager.getCurrentUser();
            if (!user) return;

            const { error } = await supabase
                .from(TABLES.audit_logs)
                .insert([{
                    user_id: user.id,
                    user_email: user.email,
                    action: action,
                    item_name: itemName,
                    details: details,
                    timestamp: new Date().toISOString()
                }]);

            if (error) throw error;
        } catch (error) {
            console.error('Error logging audit action:', error);
        }
    }

    async exportAuditLogs() {
        try {
            const { data: logs, error } = await supabase
                .from(TABLES.audit_logs)
                .select('*')
                .order('timestamp', { ascending: false });

            if (error) throw error;

            const csvContent = this.generateAuditCSV(logs);
            this.downloadCSV(csvContent, 'audit_logs.csv');
            
            authManager.showAlert('Audit logs exported successfully!', 'success');
        } catch (error) {
            console.error('Error exporting audit logs:', error);
            authManager.showAlert('Error exporting audit logs: ' + error.message, 'danger');
        }
    }

    generateAuditCSV(logs) {
        const headers = ['Timestamp', 'User Email', 'Action', 'Item Name', 'Details'];
        const csvRows = [headers.join(',')];

        logs.forEach(log => {
            const timestamp = new Date(log.timestamp).toLocaleString();
            const row = [
                `"${timestamp}"`,
                `"${log.user_email}"`,
                `"${log.action}"`,
                `"${log.item_name || 'N/A'}"`,
                `"${log.details}"`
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

    async getAuditStats() {
        try {
            const { data: logs, error } = await supabase
                .from(TABLES.audit_logs)
                .select('action, timestamp')
                .gte('timestamp', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()); // Last 30 days

            if (error) throw error;

            const stats = {
                totalActions: logs.length,
                creates: logs.filter(log => log.action === 'CREATE').length,
                updates: logs.filter(log => log.action === 'UPDATE').length,
                deletes: logs.filter(log => log.action === 'DELETE').length
            };

            return stats;
        } catch (error) {
            console.error('Error getting audit stats:', error);
            return {
                totalActions: 0,
                creates: 0,
                updates: 0,
                deletes: 0
            };
        }
    }

    async clearOldLogs(daysToKeep = 90) {
        try {
            const cutoffDate = new Date(Date.now() - daysToKeep * 24 * 60 * 60 * 1000).toISOString();
            
            const { error } = await supabase
                .from(TABLES.audit_logs)
                .delete()
                .lt('timestamp', cutoffDate);

            if (error) throw error;

            authManager.showAlert(`Old audit logs (older than ${daysToKeep} days) cleared successfully!`, 'success');
            await this.loadAuditLogs();
        } catch (error) {
            console.error('Error clearing old logs:', error);
            authManager.showAlert('Error clearing old logs: ' + error.message, 'danger');
        }
    }
}

// Initialize audit manager
const auditManager = new AuditManager();