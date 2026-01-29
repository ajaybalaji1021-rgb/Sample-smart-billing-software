class ShopMasterApp {
    constructor() {
        this.currentPage = 'dashboard';
        this.currentBillItems = [];
        this.currentPin = '';
        this.language = 'en';
        this.translations = {};
        
        this.init();
    }
    
    async init() {
        // Wait for database to initialize
        await shopDB.init();
        
        // Load translations
        await this.loadTranslations();
        
        // Load settings
        await this.loadSettings();
        
        // Initialize UI
        this.initUI();
        
        // Check PIN setup
        await this.checkPinSetup();
        
        // Load initial data
        await this.loadDashboardData();
        
        // Set up periodic updates
        setInterval(() => this.updateTime(), 60000);
        setInterval(() => this.checkAlerts(), 30000);
    }
    
    async loadTranslations() {
        try {
            const response = await fetch(`i18n/${this.language}.json`);
            this.translations = await response.json();
        } catch (error) {
            console.log('Using default translations');
            this.translations = {};
        }
    }
    
    async loadSettings() {
        this.language = await shopDB.getSetting('language') || 'en';
        const theme = await shopDB.getSetting('theme') || 'light';
        document.documentElement.setAttribute('data-theme', theme);
        
        // Update UI elements with settings
        document.getElementById('languageSelect').value = this.language;
        document.getElementById('languageSetting').value = this.language;
        document.getElementById('themeSetting').value = theme;
        
        const shopName = await shopDB.getSetting('shopName') || 'My Shop';
        const shopType = await shopDB.getSetting('shopType') || 'retail';
        
        document.getElementById('shopName').textContent = shopName;
        document.getElementById('shopNameInput').value = shopName;
        document.getElementById('shopTypeInput').value = shopType;
    }
    
    async checkPinSetup() {
        const pin = await shopDB.getSetting('pin');
        if (!pin) {
            document.querySelector('.setup-pin').classList.add('active');
        }
    }
    
    initUI() {
        // Login functionality
        this.initLogin();
        
        // Navigation
        this.initNavigation();
        
        // Dashboard
        this.initDashboard();
        
        // Billing
        this.initBilling();
        
        // Inventory
        this.initInventory();
        
        // Expenses
        this.initExpenses();
        
        // Alerts
        this.initAlerts();
        
        // Settings
        this.initSettings();
        
        // Theme toggle
        this.initThemeToggle();
        
        // Update current time
        this.updateTime();
    }
    
    initLogin() {
        let pinInput = '';
        const pinDots = document.querySelectorAll('.pin-dot');
        
        // PIN keypad
        document.querySelectorAll('.pin-key').forEach(key => {
            key.addEventListener('click', () => {
                const value = key.dataset.key;
                
                if (value === 'clear') {
                    pinInput = '';
                    this.updatePinDots(pinDots, pinInput.length);
                } else if (value === 'enter') {
                    this.verifyPin(pinInput);
                } else {
                    if (pinInput.length < 4) {
                        pinInput += value;
                        this.updatePinDots(pinDots, pinInput.length);
                        
                        if (pinInput.length === 4) {
                            setTimeout(() => this.verifyPin(pinInput), 300);
                        }
                    }
                }
            });
        });
        
        // Setup PIN
        document.getElementById('setupPinBtn').addEventListener('click', () => {
            const newPin = document.getElementById('newPin').value;
            const confirmPin = document.getElementById('confirmPin').value;
            
            if (newPin.length !== 4 || !/^\d+$/.test(newPin)) {
                this.showToast('Please enter a valid 4-digit PIN', 'error');
                return;
            }
            
            if (newPin !== confirmPin) {
                this.showToast('PINs do not match', 'error');
                return;
            }
            
            shopDB.updateSetting('pin', newPin);
            this.showToast('PIN set successfully!', 'success');
            
            // Auto login
            setTimeout(() => this.login(), 1000);
        });
        
        // Language change on login
        document.getElementById('languageSelect').addEventListener('change', (e) => {
            this.language = e.target.value;
            this.loadTranslations();
        });
    }
    
    updatePinDots(dots, filledCount) {
        dots.forEach((dot, index) => {
            if (index < filledCount) {
                dot.classList.add('filled');
            } else {
                dot.classList.remove('filled');
            }
        });
    }
    
    async verifyPin(pin) {
        const storedPin = await shopDB.getSetting('pin');
        
        if (!storedPin) {
            this.showToast('Please set up your PIN first', 'warning');
            document.querySelector('.setup-pin').classList.add('active');
            return;
        }
        
        if (pin === storedPin) {
            this.login();
        } else {
            this.showToast('Incorrect PIN', 'error');
            // Clear PIN
            setTimeout(() => {
                const dots = document.querySelectorAll('.pin-dot');
                dots.forEach(dot => dot.classList.remove('filled'));
            }, 1000);
        }
    }
    
    login() {
        document.getElementById('loginScreen').classList.remove('active');
        document.getElementById('appScreen').classList.add('active');
        
        // Request notification permission
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission();
        }
        
        this.showToast('Welcome to ShopMaster!', 'success');
    }
    
    logout() {
        document.getElementById('loginScreen').classList.add('active');
        document.getElementById('appScreen').classList.remove('active');
        
        // Clear PIN display
        const dots = document.querySelectorAll('.pin-dot');
        dots.forEach(dot => dot.classList.remove('filled'));
    }
    
    initNavigation() {
        // Menu toggle
        document.getElementById('menuToggle').addEventListener('click', () => {
            document.querySelector('.sidebar').classList.add('active');
        });
        
        document.getElementById('closeMenu').addEventListener('click', () => {
            document.querySelector('.sidebar').classList.remove('active');
        });
        
        // Nav items
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', () => {
                const page = item.dataset.page;
                this.switchPage(page);
                document.querySelector('.sidebar').classList.remove('active');
                
                // Update active nav item
                document.querySelectorAll('.nav-item').forEach(nav => {
                    nav.classList.remove('active');
                });
                item.classList.add('active');
            });
        });
        
        // Quick actions
        document.querySelectorAll('.quick-action').forEach(action => {
            action.addEventListener('click', () => {
                const actionType = action.dataset.action;
                this.handleQuickAction(actionType);
            });
        });
        
        // Logout button
        document.getElementById('logoutBtn').addEventListener('click', () => {
            this.logout();
        });
    }
    
    switchPage(page) {
        // Hide all pages
        document.querySelectorAll('.page').forEach(p => {
            p.classList.remove('active');
        });
        
        // Show selected page
        document.getElementById(`${page}Page`).classList.add('active');
        this.currentPage = page;
        
        // Load page-specific data
        switch(page) {
            case 'dashboard':
                this.loadDashboardData();
                break;
            case 'inventory':
                this.loadInventory();
                break;
            case 'billing':
                this.initNewBill();
                break;
            case 'expenses':
                this.loadExpenses();
                break;
            case 'bills':
                this.loadPreviousBills();
                break;
            case 'reports':
                this.loadReports();
                break;
            case 'alerts':
                this.loadAlerts();
                break;
        }
    }
    
    async loadDashboardData() {
        try {
            // Load today's sales
            const todaySales = await shopDB.getTodaySales();
            document.getElementById('todaySales').textContent = `₹${todaySales.toFixed(2)}`;
            
            // Load today's expenses
            const todayExpenses = await shopDB.getTodayExpenses();
            document.getElementById('todayExpenses').textContent = `₹${todayExpenses.toFixed(2)}`;
            
            // Calculate profit
            const todayProfit = todaySales - todayExpenses;
            document.getElementById('todayProfit').textContent = `₹${todayProfit.toFixed(2)}`;
            
            // Load low stock count
            const lowStockProducts = await shopDB.getLowStockProducts();
            document.getElementById('lowStockCount').textContent = lowStockProducts.length;
            
            // Load recent bills
            await this.loadRecentBills();
            
            // Load low stock table
            await this.loadLowStockTable();
            
            // Update alert count
            const alerts = await shopDB.getAll('alerts');
            const pendingAlerts = alerts.filter(a => !a.completed);
            document.getElementById('alertCount').textContent = pendingAlerts.length;
            
        } catch (error) {
            console.error('Error loading dashboard data:', error);
        }
    }
    
    async loadRecentBills() {
        const recentBills = await shopDB.getRecentBills(5);
        const tbody = document.querySelector('#recentBillsTable tbody');
        tbody.innerHTML = '';
        
        recentBills.forEach(bill => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${bill.billNumber}</td>
                <td>${bill.customerName.substring(0, 15)}${bill.customerName.length > 15 ? '...' : ''}</td>
                <td>₹${bill.total.toFixed(2)}</td>
                <td>${new Date(bill.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</td>
            `;
            tbody.appendChild(row);
        });
    }
    
    async loadLowStockTable() {
        const lowStockProducts = await shopDB.getLowStockProducts();
        const tbody = document.querySelector('#lowStockTable tbody');
        tbody.innerHTML = '';
        
        lowStockProducts.forEach(product => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${product.name}</td>
                <td><span class="stock-badge low">${product.stock} left</span></td>
                <td>
                    <button class="btn-small btn-primary" onclick="app.restockProduct(${product.id})">
                        <i class="fas fa-plus"></i> Restock
                    </button>
                </td>
            `;
            tbody.appendChild(row);
        });
    }
    
    initBilling() {
        // Initialize new bill
        this.initNewBill();
        
        // Product search
        document.getElementById('productSearch').addEventListener('input', (e) => {
            this.searchProducts(e.target.value);
        });
        
        // Add product to bill
        document.getElementById('productList').addEventListener('click', (e) => {
            if (e.target.closest('.product-item')) {
                const productId = parseInt(e.target.closest('.product-item').dataset.id);
                this.addProductToBill(productId);
            }
        });
        
        // Remove item from bill
        document.getElementById('billItemsBody').addEventListener('click', (e) => {
            if (e.target.classList.contains('remove-item')) {
                const index = parseInt(e.target.dataset.index);
                this.removeBillItem(index);
            }
        });
        
        // Save bill
        document.getElementById('saveBillBtn').addEventListener('click', () => {
            this.saveBill();
        });
        
        // Clear bill
        document.getElementById('clearBillBtn').addEventListener('click', () => {
            this.initNewBill();
        });
        
        // Print bill
        document.getElementById('printBillBtn').addEventListener('click', () => {
            this.printBill();
        });
        
        // Generate PDF
        document.getElementById('generateBillBtn').addEventListener('click', () => {
            this.generateBillPDF();
        });
        
        // Scan product (simulated)
        document.getElementById('scanProductBtn').addEventListener('click', () => {
            this.simulateBarcodeScan();
        });
    }
    
    async initNewBill() {
        this.currentBillItems = [];
        this.updateBillDisplay();
        
        // Load products for search
        await this.searchProducts('');
        
        // Set bill date
        const now = new Date();
        document.getElementById('billDate').textContent = now.toLocaleDateString() + ' ' + now.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
        
        // Get next bill number
        const lastBillNumber = await shopDB.getSetting('lastBillNumber') || 1000;
        document.getElementById('billNumber').textContent = lastBillNumber + 1;
        
        // Clear customer fields
        document.getElementById('customerName').value = '';
        document.getElementById('customerPhone').value = '';
        document.getElementById('paymentMethod').value = 'cash';
    }
    
    async searchProducts(query) {
        const products = await shopDB.getAll('products');
        const productList = document.getElementById('productList');
        
        let filteredProducts = products;
        if (query) {
            const q = query.toLowerCase();
            filteredProducts = products.filter(p => 
                p.name.toLowerCase().includes(q) || 
                p.code.toLowerCase().includes(q) ||
                p.category.toLowerCase().includes(q)
            );
        }
        
        productList.innerHTML = '';
        filteredProducts.forEach(product => {
            const div = document.createElement('div');
            div.className = 'product-item';
            div.dataset.id = product.id;
            div.innerHTML = `
                <div class="product-info">
                    <h4>${product.name} (${product.code})</h4>
                    <p class="product-stock ${product.stock <= product.lowStockAlert ? 'low' : ''}">
                        Stock: ${product.stock} ${product.unit}
                    </p>
                </div>
                <div class="product-price">
                    ₹${product.sellingPrice.toFixed(2)}
                </div>
            `;
            productList.appendChild(div);
        });
    }
    
    async addProductToBill(productId) {
        const product = await shopDB.get('products', productId);
        
        if (!product) {
            this.showToast('Product not found', 'error');
            return;
        }
        
        if (product.stock <= 0) {
            this.showToast('Product out of stock', 'error');
            return;
        }
        
        // Check if product already in bill
        const existingIndex = this.currentBillItems.findIndex(item => item.productId === productId);
        
        if (existingIndex > -1) {
            this.currentBillItems[existingIndex].quantity += 1;
            this.currentBillItems[existingIndex].total = 
                this.currentBillItems[existingIndex].quantity * this.currentBillItems[existingIndex].price;
        } else {
            this.currentBillItems.push({
                productId: product.id,
                code: product.code,
                name: product.name,
                price: product.sellingPrice,
                quantity: 1,
                total: product.sellingPrice
            });
        }
        
        this.updateBillDisplay();
        this.showToast(`${product.name} added to bill`, 'success');
    }
    
    removeBillItem(index) {
        this.currentBillItems.splice(index, 1);
        this.updateBillDisplay();
    }
    
    updateBillDisplay() {
        const tbody = document.getElementById('billItemsBody');
        tbody.innerHTML = '';
        
        let subtotal = 0;
        
        this.currentBillItems.forEach((item, index) => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${item.name}</td>
                <td>₹${item.price.toFixed(2)}</td>
                <td>
                    <input type="number" min="1" value="${item.quantity}" 
                           class="quantity-input" data-index="${index}" style="width: 60px;">
                </td>
                <td>₹${item.total.toFixed(2)}</td>
                <td>
                    <button class="remove-item" data-index="${index}">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            `;
            tbody.appendChild(row);
            
            subtotal += item.total;
        });
        
        // Add event listeners for quantity changes
        document.querySelectorAll('.quantity-input').forEach(input => {
            input.addEventListener('change', (e) => {
                const index = parseInt(e.target.dataset.index);
                const newQuantity = parseInt(e.target.value);
                
                if (newQuantity > 0) {
                    this.currentBillItems[index].quantity = newQuantity;
                    this.currentBillItems[index].total = newQuantity * this.currentBillItems[index].price;
                    this.updateBillDisplay();
                }
            });
        });
        
        // Calculate tax (0% for now, can be configured)
        const taxRate = 0;
        const tax = subtotal * taxRate;
        const total = subtotal + tax;
        
        // Update totals
        document.getElementById('billSubtotal').textContent = `₹${subtotal.toFixed(2)}`;
        document.getElementById('billTax').textContent = `₹${tax.toFixed(2)}`;
        document.getElementById('billTotal').textContent = `₹${total.toFixed(2)}`;
    }
    
    async saveBill() {
        if (this.currentBillItems.length === 0) {
            this.showToast('Add at least one product to the bill', 'warning');
            return;
        }
        
        const billData = {
            customerName: document.getElementById('customerName').value || 'Walk-in Customer',
            customerPhone: document.getElementById('customerPhone').value || '',
            items: this.currentBillItems,
            subtotal: parseFloat(document.getElementById('billSubtotal').textContent.replace('₹', '')),
            tax: parseFloat(document.getElementById('billTax').textContent.replace('₹', '')),
            total: parseFloat(document.getElementById('billTotal').textContent.replace('₹', '')),
            paymentMethod: document.getElementById('paymentMethod').value
        };
        
        try {
            const bill = await shopDB.createBill(billData);
            this.showToast(`Bill #${bill.billNumber} saved successfully!`, 'success');
            
            // Reset for new bill
            this.initNewBill();
            
            // Update dashboard
            this.loadDashboardData();
            
        } catch (error) {
            console.error('Error saving bill:', error);
            this.showToast('Error saving bill', 'error');
        }
    }
    
    async generateBillPDF() {
        if (this.currentBillItems.length === 0) {
            this.showToast('Add at least one product to generate PDF', 'warning');
            return;
        }
        
        // First save the bill
        await this.saveBill();
        
        // Get the saved bill (last one)
        const bills = await shopDB.getAll('bills');
        const lastBill = bills[bills.length - 1];
        
        // Get shop info
        const shopInfo = {
            name: await shopDB.getSetting('shopName') || 'My Shop',
            address: await shopDB.getSetting('shopAddress') || '',
            phone: await shopDB.getSetting('shopPhone') || ''
        };
        
        // Generate PDF
        const pdfBlob = await pdfGenerator.generateBill(lastBill, shopInfo);
        
        // Create download link
        const url = URL.createObjectURL(pdfBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Bill-${lastBill.billNumber}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.showToast('PDF generated and downloaded', 'success');
    }
    
    printBill() {
        window.print();
    }
    
    simulateBarcodeScan() {
        // Simulate barcode scan by showing random product
        const products = ['P001', 'P002', 'P003', 'P004'];
        const randomCode = products[Math.floor(Math.random() * products.length)];
        
        document.getElementById('productSearch').value = randomCode;
        this.searchProducts(randomCode);
        
        this.showToast(`Scanning product: ${randomCode}`, 'info');
    }
    
    initInventory() {
        // Load inventory on page show
        document.getElementById('addProductBtn').addEventListener('click', () => {
            this.showAddProductModal();
        });
        
        // Filter buttons
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.loadInventory(btn.dataset.filter);
            });
        });
        
        // Search
        document.getElementById('inventorySearch').addEventListener('input', (e) => {
            this.loadInventory('all', e.target.value);
        });
    }
    
    async loadInventory(filter = 'all', search = '') {
        const products = await shopDB.getAll('products');
        const tbody = document.getElementById('inventoryBody');
        tbody.innerHTML = '';
        
        let filteredProducts = products;
        
        // Apply filter
        if (filter === 'low') {
            filteredProducts = products.filter(p => p.stock <= p.lowStockAlert && p.stock > 0);
        } else if (filter === 'out') {
            filteredProducts = products.filter(p => p.stock <= 0);
        }
        
        // Apply search
        if (search) {
            const q = search.toLowerCase();
            filteredProducts = filteredProducts.filter(p => 
                p.name.toLowerCase().includes(q) || 
                p.code.toLowerCase().includes(q) ||
                p.category.toLowerCase().includes(q)
            );
        }
        
        // Display products
        filteredProducts.forEach(product => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${product.code}</td>
                <td>${product.name}</td>
                <td>${product.category}</td>
                <td>₹${product.purchasePrice.toFixed(2)}</td>
                <td>₹${product.sellingPrice.toFixed(2)}</td>
                <td>
                    <span class="stock-badge ${product.stock <= product.lowStockAlert ? 'low' : ''}">
                        ${product.stock} ${product.unit}
                    </span>
                </td>
                <td>
                    <button class="btn-small btn-secondary" onclick="app.editProduct(${product.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-small btn-danger" onclick="app.deleteProduct(${product.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            `;
            tbody.appendChild(row);
        });
    }
    
    showAddProductModal(product = null) {
        const modal = document.getElementById('addProductModal');
        const form = document.getElementById('productForm');
        
        if (product) {
            // Edit mode
            document.querySelector('.modal-header h3').innerHTML = '<i class="fas fa-edit"></i> Edit Product';
            document.getElementById('productCode').value = product.code;
            document.getElementById('productName').value = product.name;
            document.getElementById('productCategory').value = product.category;
            document.getElementById('productUnit').value = product.unit;
            document.getElementById('purchasePrice').value = product.purchasePrice;
            document.getElementById('sellingPrice').value = product.sellingPrice;
            document.getElementById('stockQuantity').value = product.stock;
            document.getElementById('lowStockAlert').value = product.lowStockAlert;
            document.getElementById('productDescription').value = product.description || '';
            
            // Update save button
            document.getElementById('saveProductBtn').dataset.id = product.id;
            document.getElementById('saveProductBtn').textContent = 'Update Product';
        } else {
            // Add mode
            document.querySelector('.modal-header h3').innerHTML = '<i class="fas fa-box"></i> Add New Product';
            form.reset();
            document.getElementById('productCode').value = `P${String(Math.floor(Math.random() * 1000)).padStart(3, '0')}`;
            
            // Update save button
            delete document.getElementById('saveProductBtn').dataset.id;
            document.getElementById('saveProductBtn').textContent = 'Save Product';
        }
        
        modal.classList.add('active');
        
        // Close modal
        modal.querySelectorAll('.close-modal').forEach(btn => {
            btn.addEventListener('click', () => {
                modal.classList.remove('active');
            });
        });
        
        // Save product
        document.getElementById('saveProductBtn').onclick = () => {
            this.saveProduct(product ? product.id : null);
        };
    }
    
    async saveProduct(productId) {
        const formData = {
            code: document.getElementById('productCode').value,
            name: document.getElementById('productName').value,
            category: document.getElementById('productCategory').value,
            unit: document.getElementById('productUnit').value,
            purchasePrice: parseFloat(document.getElementById('purchasePrice').value),
            sellingPrice: parseFloat(document.getElementById('sellingPrice').value),
            stock: parseInt(document.getElementById('stockQuantity').value),
            lowStockAlert: parseInt(document.getElementById('lowStockAlert').value),
            description: document.getElementById('productDescription').value,
            updatedAt: new Date()
        };
        
        try {
            if (productId) {
                // Update existing product
                await shopDB.update('products', productId, formData);
                this.showToast('Product updated successfully', 'success');
            } else {
                // Add new product
                formData.createdAt = new Date();
                await shopDB.add('products', formData);
                this.showToast('Product added successfully', 'success');
            }
            
            // Close modal
            document.getElementById('addProductModal').classList.remove('active');
            
            // Reload inventory
            this.loadInventory();
            
            // Update dashboard
            this.loadDashboardData();
            
        } catch (error) {
            console.error('Error saving product:', error);
            this.showToast('Error saving product', 'error');
        }
    }
    
    async editProduct(productId) {
        const product = await shopDB.get('products', productId);
        if (product) {
            this.showAddProductModal(product);
        }
    }
    
    async deleteProduct(productId) {
        if (confirm('Are you sure you want to delete this product?')) {
            try {
                await shopDB.delete('products', productId);
                this.showToast('Product deleted successfully', 'success');
                this.loadInventory();
            } catch (error) {
                this.showToast('Error deleting product', 'error');
            }
        }
    }
    
    async restockProduct(productId) {
        const product = await shopDB.get('products', productId);
        if (product) {
            const newStock = prompt(`Current stock: ${product.stock}${product.unit}\nEnter new stock quantity:`, product.stock + 10);
            if (newStock !== null && !isNaN(newStock)) {
                product.stock = parseInt(newStock);
                await shopDB.update('products', productId, product);
                this.showToast('Stock updated successfully', 'success');
                this.loadDashboardData();
                this.loadInventory();
            }
        }
    }
    
    initExpenses() {
        document.getElementById('addExpenseBtn').addEventListener('click', () => {
            this.showAddExpenseModal();
        });
        
        // Load expenses on page show
        // Event listener added in switchPage
    }
    
    async loadExpenses() {
        const expenses = await shopDB.getAll('expenses');
        const tbody = document.getElementById('expensesBody');
        tbody.innerHTML = '';
        
        // Sort by date (newest first)
        expenses.sort((a, b) => new Date(b.date) - new Date(a.date));
        
        expenses.forEach(expense => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${new Date(expense.date).toLocaleDateString()}</td>
                <td>${expense.category}</td>
                <td>${expense.description}</td>
                <td>₹${expense.amount.toFixed(2)}</td>
                <td>
                    <button class="btn-small btn-danger" onclick="app.deleteExpense(${expense.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            `;
            tbody.appendChild(row);
        });
        
        // Update summary
        const today = new Date().toISOString().split('T')[0];
        const todayExpenses = expenses
            .filter(e => e.date === today)
            .reduce((sum, e) => sum + e.amount, 0);
        
        document.getElementById('todayExpensesSummary').textContent = `₹${todayExpenses.toFixed(2)}`;
        
        // This month expenses
        const thisMonth = new Date().getMonth();
        const thisYear = new Date().getFullYear();
        const monthExpenses = expenses
            .filter(e => {
                const expenseDate = new Date(e.date);
                return expenseDate.getMonth() === thisMonth && expenseDate.getFullYear() === thisYear;
            })
            .reduce((sum, e) => sum + e.amount, 0);
        
        document.getElementById('monthExpenses').textContent = `₹${monthExpenses.toFixed(2)}`;
        
        // Categories count
        const categories = [...new Set(expenses.map(e => e.category))];
        document.getElementById('expenseCategories').textContent = `${categories.length} categories`;
    }
    
    showAddExpenseModal() {
        const html = `
            <div class="modal active" id="expenseModal">
                <div class="modal-content">
                    <div class="modal-header">
                        <h3><i class="fas fa-money-bill-wave"></i> Add Expense</h3>
                        <button class="close-modal">&times;</button>
                    </div>
                    <div class="modal-body">
                        <form id="expenseForm">
                            <div class="form-group">
                                <label for="expenseCategory">Category</label>
                                <select id="expenseCategory" required>
                                    <option value="">Select Category</option>
                                    <option value="rent">Rent</option>
                                    <option value="electricity">Electricity</option>
                                    <option value="water">Water</option>
                                    <option value="transport">Transport</option>
                                    <option value="salary">Salary</option>
                                    <option value="supplies">Supplies</option>
                                    <option value="maintenance">Maintenance</option>
                                    <option value="other">Other</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label for="expenseDescription">Description</label>
                                <input type="text" id="expenseDescription" required>
                            </div>
                            <div class="form-group">
                                <label for="expenseAmount">Amount (₹)</label>
                                <input type="number" id="expenseAmount" step="0.01" required>
                            </div>
                            <div class="form-group">
                                <label for="expenseDate">Date</label>
                                <input type="date" id="expenseDate" value="${new Date().toISOString().split('T')[0]}" required>
                            </div>
                        </form>
                    </div>
                    <div class="modal-footer">
                        <button class="btn-secondary close-modal">Cancel</button>
                        <button class="btn-primary" id="saveExpenseBtn">Save Expense</button>
                    </div>
                </div>
            </div>
        `;
        
        // Add modal to page
        const modalContainer = document.createElement('div');
        modalContainer.innerHTML = html;
        document.body.appendChild(modalContainer);
        
        // Close modal
        modalContainer.querySelectorAll('.close-modal').forEach(btn => {
            btn.addEventListener('click', () => {
                modalContainer.remove();
            });
        });
        
        // Save expense
        document.getElementById('saveExpenseBtn').addEventListener('click', async () => {
            const expenseData = {
                category: document.getElementById('expenseCategory').value,
                description: document.getElementById('expenseDescription').value,
                amount: parseFloat(document.getElementById('expenseAmount').value),
                date: document.getElementById('expenseDate').value,
                timestamp: new Date().getTime()
            };
            
            try {
                await shopDB.add('expenses', expenseData);
                this.showToast('Expense added successfully', 'success');
                
                // Close modal
                modalContainer.remove();
                
                // Reload expenses
                this.loadExpenses();
                
                // Update dashboard
                this.loadDashboardData();
                
            } catch (error) {
                console.error('Error adding expense:', error);
                this.showToast('Error adding expense', 'error');
            }
        });
    }
    
    async deleteExpense(expenseId) {
        if (confirm('Are you sure you want to delete this expense?')) {
            try {
                await shopDB.delete('expenses', expenseId);
                this.showToast('Expense deleted successfully', 'success');
                this.loadExpenses();
                this.loadDashboardData();
            } catch (error) {
                this.showToast('Error deleting expense', 'error');
            }
        }
    }
    
    async loadPreviousBills() {
        const bills = await shopDB.getAll('bills');
        const tbody = document.getElementById('billsBody');
        tbody.innerHTML = '';
        
        // Sort by date (newest first)
        bills.sort((a, b) => b.timestamp - a.timestamp);
        
        bills.forEach(bill => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${bill.billNumber}</td>
                <td>${new Date(bill.date).toLocaleDateString()}</td>
                <td>${bill.customerName}</td>
                <td>${bill.items.length} items</td>
                <td>₹${bill.total.toFixed(2)}</td>
                <td>${bill.paymentMethod}</td>
                <td>
                    <button class="btn-small btn-secondary" onclick="app.viewBill(${bill.id})">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn-small btn-primary" onclick="app.reprintBill(${bill.id})">
                        <i class="fas fa-print"></i>
                    </button>
                </td>
            `;
            tbody.appendChild(row);
        });
    }
    
    async viewBill(billId) {
        const bill = await shopDB.get('bills', billId);
        if (bill) {
            alert(`Bill #${bill.billNumber}\nCustomer: ${bill.customerName}\nTotal: ₹${bill.total.toFixed(2)}\nDate: ${new Date(bill.date).toLocaleDateString()}`);
        }
    }
    
    async reprintBill(billId) {
        const bill = await shopDB.get('bills', billId);
        if (bill) {
            const shopInfo = {
                name: await shopDB.getSetting('shopName') || 'My Shop',
                address: await shopDB.getSetting('shopAddress') || '',
                phone: await shopDB.getSetting('shopPhone') || ''
            };
            
            const pdfBlob = await pdfGenerator.generateBill(bill, shopInfo);
            const url = URL.createObjectURL(pdfBlob);
            window.open(url, '_blank');
        }
    }
    
    initAlerts() {
        document.getElementById('addAlertBtn').addEventListener('click', () => {
            this.showAddAlertModal();
        });
        
        // Filter alerts
        document.querySelectorAll('.alert-category-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.alert-category-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.loadAlerts(btn.dataset.category);
            });
        });
    }
    
    async loadAlerts(filter = 'all') {
        const alerts = await shopDB.getAll('alerts');
        const alertsList = document.getElementById('alertsList');
        
        let filteredAlerts = alerts;
        if (filter !== 'all') {
            filteredAlerts = alerts.filter(alert => alert.type === filter);
        }
        
        // Sort by priority and due date
        filteredAlerts.sort((a, b) => {
            if (a.completed !== b.completed) return a.completed ? 1 : -1;
            
            const priorityOrder = { high: 0, medium: 1, low: 2 };
            if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
                return priorityOrder[a.priority] - priorityOrder[b.priority];
            }
            
            return new Date(a.dueDate) - new Date(b.dueDate);
        });
        
        alertsList.innerHTML = '';
        
        filteredAlerts.forEach(alert => {
            const alertElement = document.createElement('div');
            alertElement.className = `alert-item ${alert.completed ? 'completed' : ''} ${alert.priority}`;
            alertElement.innerHTML = `
                <div class="alert-icon">
                    <i class="fas fa-bell"></i>
                </div>
                <div class="alert-content">
                    <h4>${alert.title}</h4>
                    <p>${alert.description}</p>
                    <small>Due: ${new Date(alert.dueDate).toLocaleDateString()}</small>
                </div>
                <div class="alert-actions">
                    <button class="btn-small ${alert.completed ? 'btn-secondary' : 'btn-success'}" 
                            onclick="app.toggleAlertCompletion(${alert.id})">
                        <i class="fas fa-${alert.completed ? 'undo' : 'check'}"></i>
                    </button>
                    <button class="btn-small btn-danger" onclick="app.deleteAlert(${alert.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            `;
            alertsList.appendChild(alertElement);
        });
        
        // Update alert count in sidebar
        const pendingAlerts = alerts.filter(a => !a.completed);
        document.getElementById('alertCount').textContent = pendingAlerts.length;
    }
    
    showAddAlertModal() {
        const html = `
            <div class="modal active" id="alertModal">
                <div class="modal-content">
                    <div class="modal-header">
                        <h3><i class="fas fa-bell"></i> Add Alert</h3>
                        <button class="close-modal">&times;</button>
                    </div>
                    <div class="modal-body">
                        <form id="alertForm">
                            <div class="form-group">
                                <label for="alertType">Type</label>
                                <select id="alertType" required>
                                    <option value="">Select Type</option>
                                    <option value="stock">Stock Alert</option>
                                    <option value="payment">Payment Alert</option>
                                    <option value="task">Daily Task</option>
                                    <option value="reminder">Reminder</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label for="alertTitle">Title</label>
                                <input type="text" id="alertTitle" required>
                            </div>
                            <div class="form-group">
                                <label for="alertDescription">Description</label>
                                <textarea id="alertDescription" rows="2"></textarea>
                            </div>
                            <div class="form-row">
                                <div class="form-group">
                                    <label for="alertDueDate">Due Date</label>
                                    <input type="date" id="alertDueDate" required>
                                </div>
                                <div class="form-group">
                                    <label for="alertPriority">Priority</label>
                                    <select id="alertPriority">
                                        <option value="low">Low</option>
                                        <option value="medium" selected>Medium</option>
                                        <option value="high">High</option>
                                    </select>
                                </div>
                            </div>
                        </form>
                    </div>
                    <div class="modal-footer">
                        <button class="btn-secondary close-modal">Cancel</button>
                        <button class="btn-primary" id="saveAlertBtn">Save Alert</button>
                    </div>
                </div>
            </div>
        `;
        
        const modalContainer = document.createElement('div');
        modalContainer.innerHTML = html;
        document.body.appendChild(modalContainer);
        
        // Set default date to tomorrow
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        document.getElementById('alertDueDate').value = tomorrow.toISOString().split('T')[0];
        
        // Close modal
        modalContainer.querySelectorAll('.close-modal').forEach(btn => {
            btn.addEventListener('click', () => {
                modalContainer.remove();
            });
        });
        
        // Save alert
        document.getElementById('saveAlertBtn').addEventListener('click', async () => {
            const alertData = {
                type: document.getElementById('alertType').value,
                title: document.getElementById('alertTitle').value,
                description: document.getElementById('alertDescription').value,
                dueDate: document.getElementById('alertDueDate').value,
                priority: document.getElementById('alertPriority').value,
                completed: false,
                createdAt: new Date()
            };
            
            try {
                await shopDB.add('alerts', alertData);
                this.showToast('Alert added successfully', 'success');
                
                modalContainer.remove();
                this.loadAlerts();
                
            } catch (error) {
                console.error('Error adding alert:', error);
                this.showToast('Error adding alert', 'error');
            }
        });
    }
    
    async toggleAlertCompletion(alertId) {
        const alert = await shopDB.get('alerts', alertId);
        if (alert) {
            alert.completed = !alert.completed;
            await shopDB.update('alerts', alertId, alert);
            
            const message = alert.completed ? 'Alert marked as completed' : 'Alert reopened';
            this.showToast(message, 'success');
            this.loadAlerts();
        }
    }
    
    async deleteAlert(alertId) {
        if (confirm('Are you sure you want to delete this alert?')) {
            try {
                await shopDB.delete('alerts', alertId);
                this.showToast('Alert deleted successfully', 'success');
                this.loadAlerts();
            } catch (error) {
                this.showToast('Error deleting alert', 'error');
            }
        }
    }
    
    async checkAlerts() {
        const alerts = await shopDB.getAll('alerts');
        const now = new Date();
        
        alerts.forEach(async alert => {
            if (!alert.completed) {
                const dueDate = new Date(alert.dueDate);
                const timeDiff = dueDate.getTime() - now.getTime();
                const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24));
                
                if (daysDiff <= 1 && daysDiff >= 0) {
                    // Show notification for alerts due today or tomorrow
                    if (Notification.permission === 'granted') {
                        new Notification(`ShopMaster Alert: ${alert.title}`, {
                            body: alert.description,
                            icon: '/assets/icons/icon-192x192.png'
                        });
                    } else {
                        this.showToast(`Alert: ${alert.title} - ${alert.description}`, 'warning');
                    }
                }
            }
        });
    }
    
    initSettings() {
        // Save shop settings
        document.getElementById('shopNameInput').addEventListener('change', async (e) => {
            await shopDB.updateSetting('shopName', e.target.value);
            document.getElementById('shopName').textContent = e.target.value;
            this.showToast('Shop name updated', 'success');
        });
        
        document.getElementById('shopTypeInput').addEventListener('change', async (e) => {
            await shopDB.updateSetting('shopType', e.target.value);
            this.showToast('Shop type updated', 'success');
        });
        
        // Change PIN
        document.getElementById('changePinBtn').addEventListener('click', () => {
            this.showChangePinModal();
        });
        
        // Export data
        document.getElementById('exportDataBtn').addEventListener('click', async () => {
            const data = await shopDB.exportData();
            const blob = new Blob([data], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `shopmaster-backup-${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            this.showToast('Data exported successfully', 'success');
        });
        
        // Import data
        document.getElementById('importDataBtn').addEventListener('click', () => {
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = '.json';
            
            input.onchange = async (e) => {
                const file = e.target.files[0];
                const reader = new FileReader();
                
                reader.onload = async (event) => {
                    try {
                        await shopDB.importData(event.target.result);
                        this.showToast('Data imported successfully', 'success');
                        location.reload(); // Reload to show imported data
                    } catch (error) {
                        this.showToast('Error importing data', 'error');
                    }
                };
                
                reader.readAsText(file);
            };
            
            input.click();
        });
        
        // Clear data
        document.getElementById('clearDataBtn').addEventListener('click', () => {
            if (confirm('WARNING: This will delete ALL data except settings. Are you sure?')) {
                shopDB.clearAllData().then(() => {
                    this.showToast('All data cleared', 'success');
                    setTimeout(() => location.reload(), 1000);
                }).catch(error => {
                    this.showToast('Error clearing data', 'error');
                });
            }
        });
        
        // Language setting
        document.getElementById('languageSetting').addEventListener('change', async (e) => {
            await shopDB.updateSetting('language', e.target.value);
            this.language = e.target.value;
            await this.loadTranslations();
            this.showToast('Language updated. Please refresh the page.', 'info');
        });
        
        // Theme setting
        document.getElementById('themeSetting').addEventListener('change', async (e) => {
            await shopDB.updateSetting('theme', e.target.value);
            
            if (e.target.value === 'auto') {
                const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                document.documentElement.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
            } else {
                document.documentElement.setAttribute('data-theme', e.target.value);
            }
            
            this.showToast('Theme updated', 'success');
        });
    }
    
    showChangePinModal() {
        const html = `
            <div class="modal active">
                <div class="modal-content">
                    <div class="modal-header">
                        <h3><i class="fas fa-lock"></i> Change PIN</h3>
                        <button class="close-modal">&times;</button>
                    </div>
                    <div class="modal-body">
                        <form id="changePinForm">
                            <div class="form-group">
                                <label for="currentPin">Current PIN</label>
                                <input type="password" id="currentPin" maxlength="4" required>
                            </div>
                            <div class="form-group">
                                <label for="newPinChange">New PIN</label>
                                <input type="password" id="newPinChange" maxlength="4" required>
                            </div>
                            <div class="form-group">
                                <label for="confirmPinChange">Confirm New PIN</label>
                                <input type="password" id="confirmPinChange" maxlength="4" required>
                            </div>
                        </form>
                    </div>
                    <div class="modal-footer">
                        <button class="btn-secondary close-modal">Cancel</button>
                        <button class="btn-primary" id="submitPinChange">Change PIN</button>
                    </div>
                </div>
            </div>
        `;
        
        const modalContainer = document.createElement('div');
        modalContainer.innerHTML = html;
        document.body.appendChild(modalContainer);
        
        // Close modal
        modalContainer.querySelectorAll('.close-modal').forEach(btn => {
            btn.addEventListener('click', () => {
                modalContainer.remove();
            });
        });
        
        // Submit PIN change
        document.getElementById('submitPinChange').addEventListener('click', async () => {
            const currentPin = document.getElementById('currentPin').value;
            const newPin = document.getElementById('newPinChange').value;
            const confirmPin = document.getElementById('confirmPinChange').value;
            
            if (newPin.length !== 4 || !/^\d+$/.test(newPin)) {
                this.showToast('New PIN must be 4 digits', 'error');
                return;
            }
            
            if (newPin !== confirmPin) {
                this.showToast('PINs do not match', 'error');
                return;
            }
            
            const storedPin = await shopDB.getSetting('pin');
            if (currentPin !== storedPin) {
                this.showToast('Current PIN is incorrect', 'error');
                return;
            }
            
            await shopDB.updateSetting('pin', newPin);
            this.showToast('PIN changed successfully', 'success');
            modalContainer.remove();
        });
    }
    
    initThemeToggle() {
        document.getElementById('themeToggle').addEventListener('click', () => {
            const currentTheme = document.documentElement.getAttribute('data-theme');
            const newTheme = currentTheme === 'light' ? 'dark' : 'light';
            
            document.documentElement.setAttribute('data-theme', newTheme);
            shopDB.updateSetting('theme', newTheme);
            
            const icon = document.querySelector('#themeToggle i');
            icon.className = newTheme === 'light' ? 'fas fa-moon' : 'fas fa-sun';
            
            this.showToast(`${newTheme === 'light' ? 'Light' : 'Dark'} mode enabled`, 'success');
        });
    }
    
    initDashboard() {
        document.getElementById('dashboardFilter').addEventListener('change', (e) => {
            this.loadDashboardData(); // Would filter by period in real implementation
        });
    }
    
    async loadReports() {
        // Implementation for loading reports with charts
        // This would use Chart.js to create visual reports
        const salesCtx = document.getElementById('salesExpensesChart').getContext('2d');
        const productsCtx = document.getElementById('topProductsChart').getContext('2d');
        
        // Sample data - in real app, fetch from database
        const salesData = {
            labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
            datasets: [{
                label: 'Sales',
                data: [12000, 19000, 15000, 25000, 22000, 30000, 28000],
                borderColor: '#4f46e5',
                backgroundColor: 'rgba(79, 70, 229, 0.2)',
                fill: true
            }, {
                label: 'Expenses',
                data: [4000, 3000, 5000, 7000, 6000, 8000, 7500],
                borderColor: '#ef4444',
                backgroundColor: 'rgba(239, 68, 68, 0.2)',
                fill: true
            }]
        };
        
        const productsData = {
            labels: ['Sugar', 'Rice', 'Oil', 'Soap', 'Biscuits'],
            datasets: [{
                label: 'Units Sold',
                data: [65, 59, 80, 81, 56],
                backgroundColor: [
                    '#4f46e5',
                    '#10b981',
                    '#f59e0b',
                    '#ef4444',
                    '#8b5cf6'
                ]
            }]
        };
        
        // Create charts
        new Chart(salesCtx, {
            type: 'line',
            data: salesData,
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        position: 'top',
                    }
                }
            }
        });
        
        new Chart(productsCtx, {
            type: 'bar',
            data: productsData,
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        display: false
                    }
                }
            }
        });
    }
    
    handleQuickAction(action) {
        switch(action) {
            case 'new-bill':
                this.switchPage('billing');
                break;
            case 'add-expense':
                this.showAddExpenseModal();
                break;
            case 'add-product':
                this.showAddProductModal();
                break;
            case 'view-reports':
                this.switchPage('reports');
                break;
        }
    }
    
    updateTime() {
        const now = new Date();
        const dateStr = now.toLocaleDateString('en-IN', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        });
        const timeStr = now.toLocaleTimeString('en-IN', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
        
        document.getElementById('currentDate').textContent = `${dateStr} • ${timeStr}`;
    }
    
    showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <i class="fas fa-${this.getToastIcon(type)}"></i>
            <span>${message}</span>
        `;
        
        document.getElementById('toastContainer').appendChild(toast);
        
        // Auto remove after 3 seconds
        setTimeout(() => {
            toast.style.animation = 'fadeOut 0.3s ease';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }
    
    getToastIcon(type) {
        switch(type) {
            case 'success': return 'check-circle';
            case 'error': return 'exclamation-circle';
            case 'warning': return 'exclamation-triangle';
            default: return 'info-circle';
        }
    }
}

// Initialize the app when DOM is loaded
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new ShopMasterApp();
});

// Make app globally available for onclick handlers
window.app = app;