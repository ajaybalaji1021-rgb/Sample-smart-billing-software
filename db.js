class ShopMasterDB {
    constructor() {
        this.db = null;
        this.dbName = 'ShopMasterDB';
        this.dbVersion = 3;
        
        // Define database schema
        this.stores = {
            products: '++id, code, name, category, purchasePrice, sellingPrice, stock, lowStockAlert, unit, description, createdAt',
            bills: '++id, billNumber, customerName, customerPhone, items, subtotal, tax, total, paymentMethod, date, timestamp',
            expenses: '++id, category, description, amount, date, timestamp',
            alerts: '++id, type, title, description, dueDate, completed, priority, createdAt',
            settings: 'key, value',
            shop: '++id, name, type, address, phone, logo',
            sales: '++id, date, totalSales, totalExpenses, profit'
        };
        
        this.init();
    }
    
    async init() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.dbName, this.dbVersion);
            
            request.onerror = (event) => {
                console.error('IndexedDB error:', event.target.error);
                reject(event.target.error);
            };
            
            request.onsuccess = (event) => {
                this.db = event.target.result;
                console.log('Database opened successfully');
                resolve(this.db);
            };
            
            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                
                // Create object stores if they don't exist
                Object.keys(this.stores).forEach(storeName => {
                    if (!db.objectStoreNames.contains(storeName)) {
                        const store = db.createObjectStore(storeName, { 
                            keyPath: 'id', 
                            autoIncrement: true 
                        });
                        
                        // Create indexes
                        const indexes = this.stores[storeName].split(', ')
                            .map(field => field.replace('++', ''))
                            .filter(field => field !== 'id');
                        
                        indexes.forEach(index => {
                            store.createIndex(index, index, { unique: index === 'code' });
                        });
                    }
                });
                
                // Initialize default settings
                const transaction = event.target.transaction;
                const settingsStore = transaction.objectStore('settings');
                
                const defaultSettings = [
                    { key: 'pin', value: '1234' },
                    { key: 'language', value: 'en' },
                    { key: 'theme', value: 'light' },
                    { key: 'shopName', value: 'My Shop' },
                    { key: 'shopType', value: 'retail' },
                    { key: 'taxRate', value: 0 },
                    { key: 'currency', value: '₹' },
                    { key: 'lastBillNumber', value: 1000 }
                ];
                
                defaultSettings.forEach(setting => {
                    settingsStore.add(setting);
                });
                
                // Add sample data for demo
                const productsStore = transaction.objectStore('products');
                const sampleProducts = [
                    {
                        code: 'P001',
                        name: 'Sugar (1kg)',
                        category: 'grocery',
                        purchasePrice: 40,
                        sellingPrice: 45,
                        stock: 50,
                        lowStockAlert: 10,
                        unit: 'kg',
                        description: 'White sugar 1kg pack',
                        createdAt: new Date()
                    },
                    {
                        code: 'P002',
                        name: 'Rice (5kg)',
                        category: 'grocery',
                        purchasePrice: 250,
                        sellingPrice: 280,
                        stock: 20,
                        lowStockAlert: 5,
                        unit: 'kg',
                        description: 'Basmati rice 5kg pack',
                        createdAt: new Date()
                    },
                    {
                        code: 'P003',
                        name: 'Toothpaste',
                        category: 'general',
                        purchasePrice: 55,
                        sellingPrice: 65,
                        stock: 15,
                        lowStockAlert: 5,
                        unit: 'pcs',
                        description: '100g toothpaste',
                        createdAt: new Date()
                    },
                    {
                        code: 'P004',
                        name: 'Soap',
                        category: 'general',
                        purchasePrice: 25,
                        sellingPrice: 30,
                        stock: 3,
                        lowStockAlert: 5,
                        unit: 'pcs',
                        description: 'Lux soap',
                        createdAt: new Date()
                    }
                ];
                
                sampleProducts.forEach(product => {
                    productsStore.add(product);
                });
                
                // Add sample alerts
                const alertsStore = transaction.objectStore('alerts');
                const sampleAlerts = [
                    {
                        type: 'stock',
                        title: 'Low Stock Alert',
                        description: 'Soap stock is low (3 left)',
                        dueDate: new Date(),
                        completed: false,
                        priority: 'high',
                        createdAt: new Date()
                    },
                    {
                        type: 'payment',
                        title: 'Rent Due',
                        description: 'Shop rent payment due on 5th',
                        dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
                        completed: false,
                        priority: 'medium',
                        createdAt: new Date()
                    },
                    {
                        type: 'task',
                        title: 'Daily Opening',
                        description: 'Open shop at 9 AM',
                        dueDate: new Date(),
                        completed: false,
                        priority: 'low',
                        createdAt: new Date()
                    }
                ];
                
                sampleAlerts.forEach(alert => {
                    alertsStore.add(alert);
                });
            };
        });
    }
    
    // Generic CRUD operations
    async add(storeName, data) {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([storeName], 'readwrite');
            const store = transaction.objectStore(storeName);
            const request = store.add(data);
            
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }
    
    async get(storeName, id) {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([storeName], 'readonly');
            const store = transaction.objectStore(storeName);
            const request = store.get(id);
            
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }
    
    async getAll(storeName) {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([storeName], 'readonly');
            const store = transaction.objectStore(storeName);
            const request = store.getAll();
            
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }
    
    async update(storeName, id, data) {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([storeName], 'readwrite');
            const store = transaction.objectStore(storeName);
            
            store.get(id).onsuccess = (event) => {
                const existing = event.result;
                if (existing) {
                    const updated = { ...existing, ...data };
                    const request = store.put(updated);
                    
                    request.onsuccess = () => resolve(request.result);
                    request.onerror = () => reject(request.error);
                } else {
                    reject(new Error('Record not found'));
                }
            };
        });
    }
    
    async delete(storeName, id) {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([storeName], 'readwrite');
            const store = transaction.objectStore(storeName);
            const request = store.delete(id);
            
            request.onsuccess = () => resolve(true);
            request.onerror = () => reject(request.error);
        });
    }
    
    // Specific operations for bills
    async createBill(billData) {
        const transaction = this.db.transaction(['bills', 'products', 'settings'], 'readwrite');
        
        return new Promise((resolve, reject) => {
            // Get next bill number
            const settingsStore = transaction.objectStore('settings');
            const billNumberRequest = settingsStore.get('lastBillNumber');
            
            billNumberRequest.onsuccess = () => {
                let lastBillNumber = billNumberRequest.result ? billNumberRequest.result.value : 1000;
                const newBillNumber = lastBillNumber + 1;
                
                // Update bill number in settings
                settingsStore.put({ key: 'lastBillNumber', value: newBillNumber });
                
                // Create bill
                const billsStore = transaction.objectStore('bills');
                const bill = {
                    billNumber: newBillNumber,
                    customerName: billData.customerName || 'Walk-in Customer',
                    customerPhone: billData.customerPhone || '',
                    items: billData.items,
                    subtotal: billData.subtotal,
                    tax: billData.tax,
                    total: billData.total,
                    paymentMethod: billData.paymentMethod,
                    date: new Date().toISOString().split('T')[0],
                    timestamp: new Date().getTime()
                };
                
                const billRequest = billsStore.add(bill);
                
                // Update product stock
                const productsStore = transaction.objectStore('products');
                billData.items.forEach(item => {
                    productsStore.get(item.productId).onsuccess = (event) => {
                        const product = event.result;
                        if (product) {
                            product.stock -= item.quantity;
                            productsStore.put(product);
                        }
                    };
                });
                
                billRequest.onsuccess = () => {
                    resolve({ ...bill, id: billRequest.result });
                };
                
                billRequest.onerror = () => reject(billRequest.error);
            };
        });
    }
    
    // Get today's sales
    async getTodaySales() {
        const today = new Date().toISOString().split('T')[0];
        const bills = await this.getAll('bills');
        return bills
            .filter(bill => bill.date === today)
            .reduce((total, bill) => total + bill.total, 0);
    }
    
    // Get today's expenses
    async getTodayExpenses() {
        const today = new Date().toISOString().split('T')[0];
        const expenses = await this.getAll('expenses');
        return expenses
            .filter(expense => expense.date === today)
            .reduce((total, expense) => total + expense.amount, 0);
    }
    
    // Get low stock products
    async getLowStockProducts() {
        const products = await this.getAll('products');
        return products.filter(product => product.stock <= product.lowStockAlert);
    }
    
    // Get recent bills
    async getRecentBills(limit = 5) {
        const bills = await this.getAll('bills');
        return bills
            .sort((a, b) => b.timestamp - a.timestamp)
            .slice(0, limit);
    }
    
    // Get sales report for period
    async getSalesReport(startDate, endDate) {
        const bills = await this.getAll('bills');
        return bills.filter(bill => {
            const billDate = new Date(bill.date);
            return billDate >= startDate && billDate <= endDate;
        });
    }
    
    // Get settings
    async getSetting(key) {
        const settings = await this.getAll('settings');
        const setting = settings.find(s => s.key === key);
        return setting ? setting.value : null;
    }
    
    async updateSetting(key, value) {
        const settings = await this.getAll('settings');
        const existing = settings.find(s => s.key === key);
        
        if (existing) {
            return this.update('settings', existing.id, { key, value });
        } else {
            return this.add('settings', { key, value });
        }
    }
    
    // Export all data
    async exportData() {
        const data = {};
        for (const storeName of Object.keys(this.stores)) {
            data[storeName] = await this.getAll(storeName);
        }
        return JSON.stringify(data, null, 2);
    }
    
    // Import data
    async importData(jsonData) {
        const data = JSON.parse(jsonData);
        const transaction = this.db.transaction(Object.keys(data), 'readwrite');
        
        return new Promise((resolve, reject) => {
            transaction.oncomplete = () => resolve(true);
            transaction.onerror = () => reject(transaction.error);
            
            Object.keys(data).forEach(storeName => {
                if (this.db.objectStoreNames.contains(storeName)) {
                    const store = transaction.objectStore(storeName);
                    store.clear();
                    data[storeName].forEach(item => {
                        store.add(item);
                    });
                }
            });
        });
    }
    
    // Clear all data (except settings)
    async clearAllData() {
        const transaction = this.db.transaction(
            ['products', 'bills', 'expenses', 'alerts', 'sales'], 
            'readwrite'
        );
        
        return new Promise((resolve, reject) => {
            transaction.oncomplete = () => resolve(true);
            transaction.onerror = () => reject(transaction.error);
            
            ['products', 'bills', 'expenses', 'alerts', 'sales'].forEach(storeName => {
                const store = transaction.objectStore(storeName);
                store.clear();
            });
        });
    }
}

// Create global instance
const shopDB = new ShopMasterDB();