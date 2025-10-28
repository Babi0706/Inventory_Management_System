// Main Application Controller
class App {
    constructor() {
        this.currentSection = 'inventory';
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.initializeApp();
    }

    setupEventListeners() {
        // Login form
        document.getElementById('loginForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleLogin();
        });

        // Signup link - redirect to signup page
        const signupLink = document.getElementById('signupLink');
        if (signupLink) {
            signupLink.addEventListener('click', (e) => {
                e.preventDefault();
                window.location.href = 'signup.html';
            });
        }

        // Logout button
        document.getElementById('logoutBtn').addEventListener('click', () => {
            this.handleLogout();
        });

        // Navigation
        document.querySelectorAll('[data-section]').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                this.switchSection(e.target.dataset.section);
            });
        });

        // Window events
        window.addEventListener('beforeunload', () => {
            this.cleanup();
        });
    }

    async initializeApp() {
        try {
            // Check authentication status
            const { data: { user } } = await supabase.auth.getUser();
            
            if (user) {
                this.showDashboard();
                await this.loadInitialData();
            } else {
                this.showLogin();
            }
        } catch (error) {
            console.error('Error initializing app:', error);
            this.showLogin();
        }
    }

    async handleLogin() {
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;

        if (!email || !password) {
            authManager.showAlert('Please enter both email and password', 'warning');
            return;
        }

        const result = await authManager.signIn(email, password);
        
        if (result.success) {
            await this.loadInitialData();
            // Log login action
            await auditManager.logAction('LOGIN', null, 'User logged in');
        }
    }

    // Removed - signup now handled by separate signup.html page

    async handleLogout() {
        // Log logout action
        await auditManager.logAction('LOGOUT', null, 'User logged out');
        await authManager.signOut();
    }

    showLogin() {
        document.getElementById('loginSection').classList.remove('d-none');
        document.getElementById('dashboardSection').classList.add('d-none');
    }

    showDashboard() {
        document.getElementById('loginSection').classList.add('d-none');
        document.getElementById('dashboardSection').classList.remove('d-none');
    }

    async loadInitialData() {
        try {
            // Load inventory data
            await inventoryManager.loadInventory();
            
            // Generate initial reports
            await reportsManager.generateReports();
            
            // Set default section to inventory
            this.switchSection('inventory');
        } catch (error) {
            console.error('Error loading initial data:', error);
            authManager.showAlert('Error loading data: ' + error.message, 'danger');
        }
    }

    switchSection(sectionName) {
        // Hide all sections
        document.querySelectorAll('.content-section').forEach(section => {
            section.classList.add('d-none');
        });

        // Show selected section
        const targetSection = document.getElementById(sectionName + 'Section');
        if (targetSection) {
            targetSection.classList.remove('d-none');
        }

        // Update navigation
        document.querySelectorAll('.nav-item').forEach(link => {
            link.classList.remove('active');
        });
        
        const activeLink = document.querySelector(`[data-section="${sectionName}"]`);
        if (activeLink) {
            activeLink.classList.add('active');
        }

        this.currentSection = sectionName;

        // Dispatch section change event
        document.dispatchEvent(new CustomEvent('sectionChanged', {
            detail: { section: sectionName }
        }));

        // Load section-specific data
        this.loadSectionData(sectionName);
    }

    async loadSectionData(sectionName) {
        switch (sectionName) {
            case 'inventory':
                await inventoryManager.loadInventory();
                inventoryManager.renderInventoryGrid();
                break;
            case 'reports':
                await reportsManager.generateReports();
                break;
            case 'audit':
                await auditManager.loadAuditLogs();
                break;
        }
    }

    cleanup() {
        // Perform any cleanup operations before page unload
        console.log('App cleanup');
    }

    // Utility methods
    showLoading(show = true) {
        const loadingElements = document.querySelectorAll('.loading');
        loadingElements.forEach(element => {
            if (show) {
                element.classList.remove('d-none');
            } else {
                element.classList.add('d-none');
            }
        });
    }

    formatCurrency(amount) {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD'
        }).format(amount);
    }

    formatDate(dateString) {
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.app = new App();
});

// Global error handler
window.addEventListener('error', (event) => {
    console.error('Global error:', event.error);
    if (window.authManager) {
        authManager.showAlert('An unexpected error occurred. Please refresh the page.', 'danger');
    }
});

// Handle unhandled promise rejections
window.addEventListener('unhandledrejection', (event) => {
    console.error('Unhandled promise rejection:', event.reason);
    if (window.authManager) {
        authManager.showAlert('An unexpected error occurred. Please try again.', 'danger');
    }
});