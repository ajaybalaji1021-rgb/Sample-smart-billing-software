class PDFGenerator {
    constructor() {
        this.doc = null;
        this.margin = 40;
        this.pageWidth = 210; // A4 width in mm
        this.contentWidth = this.pageWidth - (this.margin * 2);
    }
    
    async generateBill(bill, shopInfo) {
        // Load jsPDF dynamically
        const { jsPDF } = window.jspdf;
        this.doc = new jsPDF();
        
        // Set default font
        this.doc.setFont('helvetica');
        
        // Shop Header
        this.doc.setFontSize(24);
        this.doc.setFont('helvetica', 'bold');
        this.doc.text(shopInfo.name || 'MY SHOP', this.margin, 20);
        
        this.doc.setFontSize(10);
        this.doc.setFont('helvetica', 'normal');
        this.doc.text(shopInfo.address || 'Local Retail Store', this.margin, 28);
        this.doc.text(`Phone: ${shopInfo.phone || 'N/A'}`, this.margin, 32);
        
        // Bill Info
        this.doc.setFontSize(16);
        this.doc.setFont('helvetica', 'bold');
        this.doc.text('TAX INVOICE', this.pageWidth - this.margin, 20, { align: 'right' });
        
        this.doc.setFontSize(10);
        this.doc.setFont('helvetica', 'normal');
        
        const billInfoY = 40;
        this.doc.text(`Bill No: ${bill.billNumber}`, this.pageWidth - this.margin, billInfoY, { align: 'right' });
        this.doc.text(`Date: ${new Date(bill.date).toLocaleDateString()}`, this.pageWidth - this.margin, billInfoY + 5, { align: 'right' });
        this.doc.text(`Time: ${new Date(bill.timestamp).toLocaleTimeString()}`, this.pageWidth - this.margin, billInfoY + 10, { align: 'right' });
        
        // Customer Info
        const customerY = billInfoY + 20;
        this.doc.setFont('helvetica', 'bold');
        this.doc.text('Customer Details:', this.margin, customerY);
        
        this.doc.setFont('helvetica', 'normal');
        this.doc.text(`Name: ${bill.customerName}`, this.margin, customerY + 7);
        if (bill.customerPhone) {
            this.doc.text(`Phone: ${bill.customerPhone}`, this.margin, customerY + 14);
        }
        
        // Line separator
        this.doc.line(this.margin, customerY + 20, this.pageWidth - this.margin, customerY + 20);
        
        // Bill Items Table
        const tableStartY = customerY + 25;
        this.drawTableHeader(tableStartY);
        
        let currentY = tableStartY + 10;
        bill.items.forEach((item, index) => {
            if (currentY > 250) { // New page if needed
                this.doc.addPage();
                currentY = 20;
                this.drawTableHeader(currentY - 10);
                currentY += 10;
            }
            
            this.doc.text(item.name, this.margin + 5, currentY);
            this.doc.text(`₹${item.price.toFixed(2)}`, this.margin + 80, currentY);
            this.doc.text(item.quantity.toString(), this.margin + 110, currentY);
            this.doc.text(`₹${item.total.toFixed(2)}`, this.pageWidth - this.margin - 5, currentY, { align: 'right' });
            
            currentY += 8;
        });
        
        // Line before totals
        this.doc.line(this.margin, currentY + 5, this.pageWidth - this.margin, currentY + 5);
        
        // Totals
        currentY += 15;
        this.doc.text('Subtotal:', this.pageWidth - this.margin - 60, currentY);
        this.doc.text(`₹${bill.subtotal.toFixed(2)}`, this.pageWidth - this.margin - 5, currentY, { align: 'right' });
        
        currentY += 8;
        this.doc.text('Tax:', this.pageWidth - this.margin - 60, currentY);
        this.doc.text(`₹${bill.tax.toFixed(2)}`, this.pageWidth - this.margin - 5, currentY, { align: 'right' });
        
        currentY += 8;
        this.doc.setFont('helvetica', 'bold');
        this.doc.text('Total:', this.pageWidth - this.margin - 60, currentY);
        this.doc.text(`₹${bill.total.toFixed(2)}`, this.pageWidth - this.margin - 5, currentY, { align: 'right' });
        
        // Payment Method
        currentY += 15;
        this.doc.setFont('helvetica', 'normal');
        this.doc.text(`Payment Method: ${bill.paymentMethod.toUpperCase()}`, this.margin, currentY);
        
        // Thank you message
        currentY += 20;
        this.doc.setFontSize(12);
        this.doc.setFont('helvetica', 'bold');
        this.doc.text('Thank you for your business!', this.pageWidth / 2, currentY, { align: 'center' });
        
        currentY += 8;
        this.doc.setFontSize(10);
        this.doc.setFont('helvetica', 'normal');
        this.doc.text('Terms & Conditions:', this.margin, currentY);
        currentY += 8;
        this.doc.setFontSize(8);
        this.doc.text('1. Goods once sold will not be taken back.', this.margin, currentY);
        currentY += 5;
        this.doc.text('2. Subject to jurisdiction of local courts.', this.margin, currentY);
        
        // Footer
        const footerY = 280;
        this.doc.line(this.margin, footerY, this.pageWidth - this.margin, footerY);
        this.doc.setFontSize(8);
        this.doc.text('This is a computer generated invoice', this.pageWidth / 2, footerY + 5, { align: 'center' });
        
        // Return PDF as blob
        return this.doc.output('blob');
    }
    
    drawTableHeader(y) {
        this.doc.setFillColor(240, 240, 240);
        this.doc.rect(this.margin, y - 5, this.contentWidth, 10, 'F');
        
        this.doc.setFontSize(10);
        this.doc.setFont('helvetica', 'bold');
        this.doc.text('Description', this.margin + 5, y);
        this.doc.text('Price', this.margin + 80, y);
        this.doc.text('Qty', this.margin + 110, y);
        this.doc.text('Total', this.pageWidth - this.margin - 5, y, { align: 'right' });
    }
    
    generateReport(reportData) {
        // Similar structure for reports
        // Implementation for sales reports, etc.
    }
}

// Export instance
const pdfGenerator = new PDFGenerator();