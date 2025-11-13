class DashboardFinanceiro {
    constructor() {
        this.transactions = [];
        this.filteredTransactions = [];
        this.categoryColors = {
            'Mercado': '#FF6384',
            'Alimentação': '#36A2EB',
            'Transporte': '#FFCE56',
            'Serviços': '#4BC0C0',
            'Saúde': '#9966FF',
            'Entretenimento': '#FF9F40',
            'Compras': '#FF6384',
            'Educação': '#4BC0C0',
            'Casa': '#C9CBCF',
            'Vestuário': '#FF9F40',
            'Beleza': '#9966FF',
            'Outros': '#CCCCCC',
            'Receita': '#4CAF50',
            'Parcelas': '#36A2EB'
        };
        
        this.charts = {};
        this.currentFilters = {};
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.checkStoredData();
        this.initializeDateFilters();
    }

    setupEventListeners() {
        // Filtros
        document.getElementById('dateRange').addEventListener('change', (e) => this.handleDateRangeChange(e));
        document.getElementById('startDate').addEventListener('change', () => this.applyFilters());
        document.getElementById('endDate').addEventListener('change', () => this.applyFilters());
        document.getElementById('categoryFilter').addEventListener('change', () => this.applyFilters());
        document.getElementById('merchantFilter').addEventListener('change', () => this.applyFilters());
        document.getElementById('amountFilter').addEventListener('change', () => this.applyFilters());
        
        // Botões de filtro
        document.getElementById('applyFilters').addEventListener('click', () => this.applyFilters());
        document.getElementById('resetFilters').addEventListener('click', () => this.resetFilters());
        
        // Tabs
        document.querySelectorAll('.tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                const tabId = e.target.getAttribute('data-tab');
                this.switchTab(tabId);
            });
        });
        
        // Modais
        document.getElementById('showUploadBtn').addEventListener('click', () => this.showUploadModal());
        document.getElementById('uploadBtn').addEventListener('click', () => this.showUploadModal());
        document.querySelectorAll('.close-modal').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.target.closest('.modal').style.display = 'none';
            });
        });
        
        // Formulário de upload
        document.getElementById('uploadForm').addEventListener('submit', (e) => this.handleUpload(e));
        
        // Ações
        document.getElementById('exportBtn').addEventListener('click', () => this.exportReport());
        document.getElementById('clearDataBtn').addEventListener('click', () => this.clearData());
        
        // Fechar modais ao clicar fora
        window.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                e.target.style.display = 'none';
            }
        });
    }

    initializeDateFilters() {
        const today = new Date();
        const lastYear = new Date(today.getFullYear() - 1, today.getMonth(), today.getDate());
        
        document.getElementById('startDate').value = lastYear.toISOString().split('T')[0];
        document.getElementById('endDate').value = today.toISOString().split('T')[0];
    }

    handleDateRangeChange(e) {
        const customDateRange = document.getElementById('customDateRange');
        const customDateRangeEnd = document.getElementById('customDateRangeEnd');
        
        if (e.target.value === 'custom') {
            customDateRange.style.display = 'block';
            customDateRangeEnd.style.display = 'block';
        } else {
            customDateRange.style.display = 'none';
            customDateRangeEnd.style.display = 'none';
            this.applyFilters();
        }
    }

    async handleUpload(e) {
        e.preventDefault();
        
        const formData = new FormData();
        const files = document.getElementById('csvFiles').files;
        const statusElement = document.getElementById('uploadStatus');
        
        if (files.length === 0) {
            this.showStatus('Selecione pelo menos um arquivo CSV', 'error');
            return;
        }
        
        for (let i = 0; i < files.length; i++) {
            if (!files[i].name.toLowerCase().endsWith('.csv')) {
                this.showStatus('Apenas arquivos CSV são permitidos', 'error');
                return;
            }
            formData.append('csvFiles[]', files[i]);
        }
        
        this.showStatus('Processando arquivos...', 'info', true);
        
        try {
            const response = await fetch('processar_dados.php', {
                method: 'POST',
                body: formData,
            });
            
            if (!response.ok) {
                throw new Error(`Erro HTTP: ${response.status}`);
            }
            
            const result = await response.json();
            
            if (result.success) {
                this.transactions = result.data;
                localStorage.setItem('nubankTransactions', JSON.stringify(this.transactions));
                this.showStatus(result.message, 'success');
                setTimeout(() => {
                    this.hideUploadModal();
                    this.showDashboard();
                }, 2000);
            } else {
                this.showStatus(result.message, 'error');
            }
        } catch (error) {
            console.error('Erro completo:', error);
            this.showStatus(`Erro: ${error.message}`, 'error');
        }
    }

    showStatus(message, type = 'info', loading = false) {
        const statusElement = document.getElementById('uploadStatus');
        const loadingHtml = loading ? '<div class="loading"></div>' : '';
        statusElement.innerHTML = `<div class="status-message ${type}">${message}${loadingHtml}</div>`;
    }

    showUploadModal() {
        document.getElementById('uploadModal').style.display = 'flex';
    }

    hideUploadModal() {
        document.getElementById('uploadModal').style.display = 'none';
        document.getElementById('uploadStatus').innerHTML = '';
        document.getElementById('uploadForm').reset();
    }

    checkStoredData() {
        const storedData = localStorage.getItem('nubankTransactions');
        if (storedData) {
            try {
                this.transactions = JSON.parse(storedData);
                this.showDashboard();
            } catch (e) {
                console.error('Erro ao carregar dados salvos:', e);
                localStorage.removeItem('nubankTransactions');
            }
        }
    }

    showDashboard() {
        document.getElementById('dataStatus').style.display = 'none';
        document.getElementById('dashboard').style.display = 'block';
        this.populateFilters();
        this.applyFilters();
    }

    populateFilters() {
        // Categorias
        const categories = [...new Set(this.transactions.map(t => t.category))].sort();
        const categoryFilter = document.getElementById('categoryFilter');
        categoryFilter.innerHTML = '<option value="all">Todas as categorias</option>';
        
        categories.forEach(category => {
            const option = document.createElement('option');
            option.value = category;
            option.textContent = category;
            categoryFilter.appendChild(option);
        });
        
        // Estabelecimentos
        const merchants = [...new Set(this.transactions.map(t => t.title))].sort();
        const merchantFilter = document.getElementById('merchantFilter');
        merchantFilter.innerHTML = '<option value="all">Todos os estabelecimentos</option>';
        
        merchants.forEach(merchant => {
            const option = document.createElement('option');
            option.value = merchant;
            option.textContent = merchant.length > 50 ? merchant.substring(0, 47) + '...' : merchant;
            option.title = merchant;
            merchantFilter.appendChild(option);
        });
    }

    applyFilters() {
        this.filteredTransactions = this.getFilteredTransactions();
        this.updateQuickStats();
        this.updateCharts();
        this.updateRankings();
        this.updateTransactionsTable();
    }

    resetFilters() {
        document.getElementById('dateRange').value = 'all';
        document.getElementById('categoryFilter').value = 'all';
        document.getElementById('merchantFilter').value = 'all';
        document.getElementById('amountFilter').value = 'all';
        document.getElementById('customDateRange').style.display = 'none';
        document.getElementById('customDateRangeEnd').style.display = 'none';
        
        this.applyFilters();
    }

    getFilteredTransactions() {
        let filtered = [...this.transactions];
        const dateRange = document.getElementById('dateRange').value;
        
        // Filtro por período
        if (dateRange !== 'all') {
            let startDate;
            const today = new Date();
            
            switch (dateRange) {
                case 'last30':
                    startDate = new Date(today);
                    startDate.setDate(today.getDate() - 30);
                    break;
                case 'last90':
                    startDate = new Date(today);
                    startDate.setDate(today.getDate() - 90);
                    break;
                case 'last365':
                    startDate = new Date(today);
                    startDate.setDate(today.getDate() - 365);
                    break;
                case 'custom':
                    const startDateInput = document.getElementById('startDate').value;
                    const endDateInput = document.getElementById('endDate').value;
                    
                    if (startDateInput && endDateInput) {
                        startDate = new Date(startDateInput);
                        const endDate = new Date(endDateInput);
                        endDate.setHours(23, 59, 59, 999);
                        
                        filtered = filtered.filter(t => {
                            const transactionDate = new Date(t.date);
                            return transactionDate >= startDate && transactionDate <= endDate;
                        });
                    }
                    break;
            }
            
            if (dateRange !== 'custom' && startDate) {
                filtered = filtered.filter(t => {
                    const transactionDate = new Date(t.date);
                    return transactionDate >= startDate;
                });
            }
        }
        
        // Filtro por categoria
        const category = document.getElementById('categoryFilter').value;
        if (category !== 'all') {
            filtered = filtered.filter(t => t.category === category);
        }
        
        // Filtro por estabelecimento
        const merchant = document.getElementById('merchantFilter').value;
        if (merchant !== 'all') {
            filtered = filtered.filter(t => t.title === merchant);
        }
        
        // Filtro por valor
        const amountFilter = document.getElementById('amountFilter').value;
        if (amountFilter !== 'all') {
            filtered = filtered.filter(t => {
                const amount = Math.abs(t.amount);
                switch (amountFilter) {
                    case '0-50': return amount <= 50;
                    case '50-100': return amount > 50 && amount <= 100;
                    case '100-500': return amount > 100 && amount <= 500;
                    case '500+': return amount > 500;
                    default: return true;
                }
            });
        }
        
        return filtered;
    }

    updateQuickStats() {
        const expenses = this.filteredTransactions.filter(t => t.amount > 0);
        const income = this.filteredTransactions.filter(t => t.amount < 0);
        
        const totalSpent = expenses.reduce((sum, t) => sum + t.amount, 0);
        
        // Categoria principal
        let mainCategory = '-';
        if (expenses.length > 0) {
            const categoryTotals = {};
            expenses.forEach(t => {
                categoryTotals[t.category] = (categoryTotals[t.category] || 0) + t.amount;
            });
            
            mainCategory = Object.keys(categoryTotals).reduce((a, b) => 
                categoryTotals[a] > categoryTotals[b] ? a : b
            );
        }
        
        document.getElementById('totalSpentQuick').textContent = this.formatCurrency(totalSpent);
        document.getElementById('mainCategoryQuick').textContent = mainCategory;
        document.getElementById('transactionsCount').textContent = this.filteredTransactions.length;
        document.getElementById('merchantsCount').textContent = [...new Set(this.filteredTransactions.map(t => t.title))].length;
    }

    updateCharts() {
        this.createCategoryChart();
        this.createTimelineChart();
        this.createMonthlyChart();
        this.createBalanceChart();
    }

    createCategoryChart() {
        const expenses = this.filteredTransactions.filter(t => t.amount > 0);
        const categoryData = {};
        
        expenses.forEach(t => {
            categoryData[t.category] = (categoryData[t.category] || 0) + t.amount;
        });
        
        const categoryLabels = Object.keys(categoryData);
        const categoryValues = Object.values(categoryData);
        const categoryColorsArray = categoryLabels.map(label => this.categoryColors[label] || '#CCCCCC');
        
        const ctx = document.getElementById('categoryChart').getContext('2d');
        
        if (this.charts.category) {
            this.charts.category.destroy();
        }
        
        this.charts.category = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: categoryLabels,
                datasets: [{
                    data: categoryValues,
                    backgroundColor: categoryColorsArray,
                    borderWidth: 2,
                    borderColor: '#fff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'right',
                        labels: {
                            padding: 20,
                            usePointStyle: true
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: (context) => {
                                const label = context.label || '';
                                const value = context.raw || 0;
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = ((value / total) * 100).toFixed(1);
                                return `${label}: ${this.formatCurrency(value)} (${percentage}%)`;
                            }
                        }
                    }
                },
                onClick: (evt, elements) => {
                    if (elements.length > 0) {
                        const index = elements[0].index;
                        const category = categoryLabels[index];
                        this.showAnalysis('categories', { category });
                    }
                }
            }
        });
    }

    createTimelineChart() {
        const expenses = this.filteredTransactions.filter(t => t.amount > 0);
        const timelineData = {};
        
        expenses.forEach(t => {
            timelineData[t.date] = (timelineData[t.date] || 0) + t.amount;
        });
        
        const sortedDates = Object.keys(timelineData).sort();
        const timelineValues = sortedDates.map(date => timelineData[date]);
        
        const ctx = document.getElementById('timelineChart').getContext('2d');
        
        if (this.charts.timeline) {
            this.charts.timeline.destroy();
        }
        
        this.charts.timeline = new Chart(ctx, {
            type: 'line',
            data: {
                labels: sortedDates,
                datasets: [{
                    label: 'Gastos por dia',
                    data: timelineValues,
                    borderColor: '#8A05BE',
                    backgroundColor: 'rgba(138, 5, 190, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: '#8A05BE',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2,
                    pointRadius: 4,
                    pointHoverRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: (value) => `R$ ${value.toFixed(0)}`
                        }
                    },
                    x: {
                        ticks: {
                            maxTicksLimit: 8
                        }
                    }
                },
                plugins: {
                    tooltip: {
                        callbacks: {
                            label: (context) => `Gasto: ${this.formatCurrency(context.raw)}`
                        }
                    }
                },
                onClick: (evt, elements) => {
                    if (elements.length > 0) {
                        this.showAnalysis('timeline');
                    }
                }
            }
        });
    }

    createMonthlyChart() {
        const expenses = this.filteredTransactions.filter(t => t.amount > 0);
        const monthlyData = {};
        
        expenses.forEach(t => {
            const date = new Date(t.date);
            const monthYear = `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}`;
            monthlyData[monthYear] = (monthlyData[monthYear] || 0) + t.amount;
        });
        
        const sortedMonths = Object.keys(monthlyData).sort();
        const monthlyValues = sortedMonths.map(month => monthlyData[month]);
        const monthLabels = sortedMonths.map(month => {
            const [year, monthNum] = month.split('-');
            return `${monthNum}/${year}`;
        });
        
        const ctx = document.getElementById('monthlyChart').getContext('2d');
        
        if (this.charts.monthly) {
            this.charts.monthly.destroy();
        }
        
        this.charts.monthly = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: monthLabels,
                datasets: [{
                    label: 'Gastos Mensais',
                    data: monthlyValues,
                    backgroundColor: 'rgba(138, 5, 190, 0.8)',
                    borderColor: '#8A05BE',
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: (value) => `R$ ${value.toFixed(0)}`
                        }
                    }
                },
                plugins: {
                    tooltip: {
                        callbacks: {
                            label: (context) => `Total: ${this.formatCurrency(context.raw)}`
                        }
                    }
                },
                onClick: (evt, elements) => {
                    if (elements.length > 0) {
                        this.showAnalysis('monthly');
                    }
                }
            }
        });
    }

    createBalanceChart() {
        const transactions = this.filteredTransactions;
        const income = transactions.filter(t => t.amount < 0).reduce((sum, t) => sum + Math.abs(t.amount), 0);
        const expenses = transactions.filter(t => t.amount > 0).reduce((sum, t) => sum + t.amount, 0);
        const balance = income - expenses;
        
        const ctx = document.getElementById('balanceChart').getContext('2d');
        
        if (this.charts.balance) {
            this.charts.balance.destroy();
        }
        
        this.charts.balance = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Receitas', 'Despesas', 'Saldo'],
                datasets: [{
                    data: [income, expenses, Math.max(0, balance)],
                    backgroundColor: ['#4CAF50', '#FF5252', '#2196F3'],
                    borderWidth: 2,
                    borderColor: '#fff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'right'
                    },
                    tooltip: {
                        callbacks: {
                            label: (context) => {
                                const label = context.label || '';
                                const value = context.raw || 0;
                                return `${label}: ${this.formatCurrency(value)}`;
                            }
                        }
                    }
                },
                onClick: (evt, elements) => {
                    if (elements.length > 0) {
                        this.showAnalysis('balance');
                    }
                }
            }
        });
    }

    updateRankings() {
        const expenses = this.filteredTransactions.filter(t => t.amount > 0);
        
        // Ranking por valor
        const merchantTotals = {};
        expenses.forEach(t => {
            merchantTotals[t.title] = (merchantTotals[t.title] || 0) + t.amount;
        });
        
        const sortedByAmount = Object.entries(merchantTotals)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 10);
        
        const topSpendersList = document.getElementById('topSpendersList');
        topSpendersList.innerHTML = '';
        
        sortedByAmount.forEach(([merchant, amount], index) => {
            const item = document.createElement('div');
            item.className = 'ranking-item';
            item.innerHTML = `
                <div class="ranking-name">
                    <div class="ranking-number">${index + 1}</div>
                    <div class="ranking-text">
                        <div class="ranking-merchant">${merchant}</div>
                        <div class="ranking-category">${this.getMerchantCategory(merchant)}</div>
                    </div>
                </div>
                <div class="ranking-value negative">${this.formatCurrency(amount)}</div>
            `;
            
            item.addEventListener('click', () => {
                this.showMerchantAnalysis(merchant);
            });
            
            topSpendersList.appendChild(item);
        });
        
        // Ranking por frequência
        const merchantCounts = {};
        expenses.forEach(t => {
            merchantCounts[t.title] = (merchantCounts[t.title] || 0) + 1;
        });
        
        const sortedByFrequency = Object.entries(merchantCounts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 10);
        
        const frequentList = document.getElementById('frequentList');
        frequentList.innerHTML = '';
        
        sortedByFrequency.forEach(([merchant, count], index) => {
            const item = document.createElement('div');
            item.className = 'ranking-item';
            item.innerHTML = `
                <div class="ranking-name">
                    <div class="ranking-number">${index + 1}</div>
                    <div class="ranking-text">
                        <div class="ranking-merchant">${merchant}</div>
                        <div class="ranking-category">${this.getMerchantCategory(merchant)}</div>
                    </div>
                </div>
                <div class="ranking-value">${count} compras</div>
            `;
            
            item.addEventListener('click', () => {
                this.showMerchantAnalysis(merchant);
            });
            
            frequentList.appendChild(item);
        });
    }

    getMerchantCategory(merchant) {
        const transaction = this.transactions.find(t => t.title === merchant);
        return transaction ? transaction.category : 'Outros';
    }

    updateTransactionsTable() {
        const recentTransactions = this.filteredTransactions
            .sort((a, b) => new Date(b.date) - new Date(a.date))
            .slice(0, 15);
        
        const tableBody = document.querySelector('#recentTransactions tbody');
        tableBody.innerHTML = '';
        
        recentTransactions.forEach(transaction => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${this.formatDate(transaction.date)}</td>
                <td class="transaction-title">${transaction.title}</td>
                <td class="${transaction.amount > 0 ? 'negative' : 'positive'}">${this.formatCurrency(transaction.amount)}</td>
                <td><span class="category-badge">${transaction.category}</span></td>
            `;
            
            row.addEventListener('click', () => {
                this.showTransactionDetails(transaction);
            });
            
            tableBody.appendChild(row);
        });
    }

    showTransactionDetails(transaction) {
        const modal = document.getElementById('transactionModal');
        const details = document.getElementById('transactionDetails');
        
        const similarTransactions = this.transactions
            .filter(t => t.title === transaction.title)
            .sort((a, b) => new Date(b.date) - new Date(a.date));
        
        const totalSpent = similarTransactions
            .filter(t => t.amount > 0)
            .reduce((sum, t) => sum + t.amount, 0);
        
        const frequency = similarTransactions.length;
        const average = totalSpent / frequency;
        
        details.innerHTML = `
            <div class="transaction-details">
                <div class="detail-row">
                    <span class="detail-label">Data:</span>
                    <span class="detail-value">${this.formatDate(transaction.date)}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Descrição:</span>
                    <span class="detail-value">${transaction.title}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Valor:</span>
                    <span class="detail-value ${transaction.amount > 0 ? 'negative' : 'positive'}">${this.formatCurrency(transaction.amount)}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Categoria:</span>
                    <span class="detail-value"><span class="category-badge">${transaction.category}</span></span>
                </div>
            </div>
            
            <div class="analysis-section">
                <h3>Estatísticas deste Estabelecimento</h3>
                <div class="detail-row">
                    <span class="detail-label">Total Gasto:</span>
                    <span class="detail-value negative">${this.formatCurrency(totalSpent)}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Frequência:</span>
                    <span class="detail-value">${frequency} compras</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Valor Médio:</span>
                    <span class="detail-value">${this.formatCurrency(average)}</span>
                </div>
            </div>
            
            ${frequency > 1 ? `
            <div class="analysis-section">
                <h3>Últimas Transações Similares</h3>
                <div class="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Data</th>
                                <th>Valor</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${similarTransactions.slice(0, 5).map(t => `
                                <tr>
                                    <td>${this.formatDate(t.date)}</td>
                                    <td class="${t.amount > 0 ? 'negative' : 'positive'}">${this.formatCurrency(t.amount)}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
            ` : ''}
            
            <div class="form-actions" style="margin-top: 20px;">
                <button class="btn btn-primary" onclick="dashboard.showMerchantAnalysis('${transaction.title.replace(/'/g, "\\'")}')">
                    Ver Análise Completa do Estabelecimento
                </button>
            </div>
        `;
        
        modal.style.display = 'flex';
    }

    showAnalysis(type, options = {}) {
        const modal = document.getElementById('analysisModal');
        const content = document.getElementById('analysisContent');
        
        let analysisHTML = '';
        
        switch (type) {
            case 'overview':
                analysisHTML = this.getOverviewAnalysis();
                break;
            case 'categories':
                analysisHTML = this.getCategoryAnalysis(options.category);
                break;
            case 'merchants':
                analysisHTML = this.getMerchantAnalysis();
                break;
            case 'timeline':
                analysisHTML = this.getTimelineAnalysis();
                break;
            case 'monthly':
                analysisHTML = this.getMonthlyAnalysis();
                break;
            case 'balance':
                analysisHTML = this.getBalanceAnalysis();
                break;
            case 'transactions':
                analysisHTML = this.getAllTransactionsAnalysis();
                break;
            default:
                analysisHTML = this.getOverviewAnalysis();
        }
        
        content.innerHTML = analysisHTML;
        modal.style.display = 'flex';
    }

    getOverviewAnalysis() {
        const expenses = this.filteredTransactions.filter(t => t.amount > 0);
        const income = this.filteredTransactions.filter(t => t.amount < 0);
        
        const totalSpent = expenses.reduce((sum, t) => sum + t.amount, 0);
        const totalIncome = Math.abs(income.reduce((sum, t) => sum + t.amount, 0));
        const netBalance = totalIncome - totalSpent;
        
        // Análise por categoria
        const categoryData = {};
        expenses.forEach(t => {
            categoryData[t.category] = (categoryData[t.category] || 0) + t.amount;
        });
        
        const categoryAnalysis = Object.entries(categoryData)
            .sort((a, b) => b[1] - a[1])
            .map(([category, amount]) => `
                <div class="detail-row">
                    <span class="detail-label">${category}</span>
                    <span class="detail-value negative">${this.formatCurrency(amount)}</span>
                </div>
            `).join('');
        
        return `
            <div class="analysis-section">
                <h3>Visão Geral</h3>
                <div class="detail-row">
                    <span class="detail-label">Total de Transações:</span>
                    <span class="detail-value">${this.filteredTransactions.length}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Total Gasto:</span>
                    <span class="detail-value negative">${this.formatCurrency(totalSpent)}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Total Recebido:</span>
                    <span class="detail-value positive">${this.formatCurrency(totalIncome)}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Saldo Líquido:</span>
                    <span class="detail-value ${netBalance >= 0 ? 'positive' : 'negative'}">${this.formatCurrency(netBalance)}</span>
                </div>
            </div>
            
            <div class="analysis-section">
                <h3>Distribuição por Categoria</h3>
                ${categoryAnalysis}
            </div>
            
            <div class="analysis-section">
                <h3>Período Analisado</h3>
                <div class="detail-row">
                    <span class="detail-label">Data Inicial:</span>
                    <span class="detail-value">${this.getFilterDateRange().start}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Data Final:</span>
                    <span class="detail-value">${this.getFilterDateRange().end}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Dias com Transações:</span>
                    <span class="detail-value">${[...new Set(expenses.map(t => t.date))].length} dias</span>
                </div>
            </div>
        `;
    }

    getCategoryAnalysis(specificCategory = null) {
        const expenses = this.filteredTransactions.filter(t => t.amount > 0);
        const categories = specificCategory ? [specificCategory] : [...new Set(expenses.map(t => t.category))];
        
        let analysisHTML = '';
        
        categories.forEach(category => {
            const categoryTransactions = expenses.filter(t => t.category === category);
            const total = categoryTransactions.reduce((sum, t) => sum + t.amount, 0);
            const average = total / categoryTransactions.length;
            const maxTransaction = Math.max(...categoryTransactions.map(t => t.amount));
            const minTransaction = Math.min(...categoryTransactions.map(t => t.amount));
            
            analysisHTML += `
                <div class="analysis-section">
                    <h3>${category}</h3>
                    <div class="detail-row">
                        <span class="detail-label">Total Gasto:</span>
                        <span class="detail-value negative">${this.formatCurrency(total)}</span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Número de Transações:</span>
                        <span class="detail-value">${categoryTransactions.length}</span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Valor Médio:</span>
                        <span class="detail-value">${this.formatCurrency(average)}</span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Maior Gasto:</span>
                        <span class="detail-value negative">${this.formatCurrency(maxTransaction)}</span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Menor Gasto:</span>
                        <span class="detail-value">${this.formatCurrency(minTransaction)}</span>
                    </div>
                </div>
            `;
        });
        
        return analysisHTML;
    }

    showMerchantAnalysis(merchant) {
        const modal = document.getElementById('analysisModal');
        const content = document.getElementById('analysisContent');
        
        content.innerHTML = this.getMerchantAnalysis(merchant);
        modal.style.display = 'flex';
    }

    getMerchantAnalysis(specificMerchant = null) {
        const expenses = this.filteredTransactions.filter(t => t.amount > 0);
        const merchants = specificMerchant ? [specificMerchant] : [...new Set(expenses.map(t => t.title))].slice(0, 10);
        
        let analysisHTML = '';
        
        merchants.forEach(merchant => {
            const merchantTransactions = expenses.filter(t => t.title === merchant);
            const total = merchantTransactions.reduce((sum, t) => sum + t.amount, 0);
            const average = total / merchantTransactions.length;
            const category = merchantTransactions[0]?.category || 'Outros';
            const firstTransaction = merchantTransactions[merchantTransactions.length - 1]?.date;
            const lastTransaction = merchantTransactions[0]?.date;
            
            analysisHTML += `
                <div class="analysis-section">
                    <h3>${merchant}</h3>
                    <div class="detail-row">
                        <span class="detail-label">Categoria:</span>
                        <span class="detail-value"><span class="category-badge">${category}</span></span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Total Gasto:</span>
                        <span class="detail-value negative">${this.formatCurrency(total)}</span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Número de Compras:</span>
                        <span class="detail-value">${merchantTransactions.length}</span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Valor Médio:</span>
                        <span class="detail-value">${this.formatCurrency(average)}</span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Primeira Compra:</span>
                        <span class="detail-value">${this.formatDate(firstTransaction)}</span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Última Compra:</span>
                        <span class="detail-value">${this.formatDate(lastTransaction)}</span>
                    </div>
                </div>
                
                <div class="analysis-section">
                    <h4>Últimas Transações</h4>
                    <div class="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Data</th>
                                    <th>Valor</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${merchantTransactions.slice(0, 10).map(t => `
                                    <tr onclick="dashboard.showTransactionDetails(${JSON.stringify(t).replace(/"/g, '&quot;')})">
                                        <td>${this.formatDate(t.date)}</td>
                                        <td class="negative">${this.formatCurrency(t.amount)}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            `;
        });
        
        return analysisHTML;
    }

    getTimelineAnalysis() {
        const expenses = this.filteredTransactions.filter(t => t.amount > 0);
        const dailyData = {};
        
        expenses.forEach(t => {
            dailyData[t.date] = (dailyData[t.date] || 0) + t.amount;
        });
        
        const days = Object.keys(dailyData).sort();
        const values = days.map(day => dailyData[day]);
        
        const maxDay = days[values.indexOf(Math.max(...values))];
        const minDay = days[values.indexOf(Math.min(...values))];
        const averageDaily = values.reduce((a, b) => a + b, 0) / values.length;
        
        return `
            <div class="analysis-section">
                <h3>Análise Temporal</h3>
                <div class="detail-row">
                    <span class="detail-label">Período Analisado:</span>
                    <span class="detail-value">${days.length} dias</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Gasto Médio Diário:</span>
                    <span class="detail-value negative">${this.formatCurrency(averageDaily)}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Dia com Maior Gasto:</span>
                    <span class="detail-value">${this.formatDate(maxDay)} - ${this.formatCurrency(dailyData[maxDay])}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Dia com Menor Gasto:</span>
                    <span class="detail-value">${this.formatDate(minDay)} - ${this.formatCurrency(dailyData[minDay])}</span>
                </div>
            </div>
            
            <div class="analysis-section">
                <h3>Evolução Diária</h3>
                <div class="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Data</th>
                                <th>Total Gasto</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${days.map(day => `
                                <tr>
                                    <td>${this.formatDate(day)}</td>
                                    <td class="negative">${this.formatCurrency(dailyData[day])}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    getMonthlyAnalysis() {
        const expenses = this.filteredTransactions.filter(t => t.amount > 0);
        const monthlyData = {};
        
        expenses.forEach(t => {
            const date = new Date(t.date);
            const monthYear = `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}`;
            monthlyData[monthYear] = (monthlyData[monthYear] || 0) + t.amount;
        });
        
        const sortedMonths = Object.keys(monthlyData).sort();
        const monthlyValues = sortedMonths.map(month => monthlyData[month]);
        
        const maxMonth = sortedMonths[monthlyValues.indexOf(Math.max(...monthlyValues))];
        const minMonth = sortedMonths[monthlyValues.indexOf(Math.min(...monthlyValues))];
        const averageMonthly = monthlyValues.reduce((a, b) => a + b, 0) / monthlyValues.length;
        
        const monthLabels = sortedMonths.map(month => {
            const [year, monthNum] = month.split('-');
            return `${monthNum}/${year}`;
        });
        
        return `
            <div class="analysis-section">
                <h3>Análise Mensal</h3>
                <div class="detail-row">
                    <span class="detail-label">Período Analisado:</span>
                    <span class="detail-value">${sortedMonths.length} meses</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Gasto Médio Mensal:</span>
                    <span class="detail-value negative">${this.formatCurrency(averageMonthly)}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Mês com Maior Gasto:</span>
                    <span class="detail-value">${this.formatMonth(maxMonth)} - ${this.formatCurrency(monthlyData[maxMonth])}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Mês com Menor Gasto:</span>
                    <span class="detail-value">${this.formatMonth(minMonth)} - ${this.formatCurrency(monthlyData[minMonth])}</span>
                </div>
            </div>
            
            <div class="analysis-section">
                <h3>Evolução Mensal</h3>
                <div class="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Mês</th>
                                <th>Total Gasto</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${sortedMonths.map((month, index) => `
                                <tr>
                                    <td>${monthLabels[index]}</td>
                                    <td class="negative">${this.formatCurrency(monthlyValues[index])}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    getBalanceAnalysis() {
        const transactions = this.filteredTransactions;
        const income = transactions.filter(t => t.amount < 0);
        const expenses = transactions.filter(t => t.amount > 0);
        
        const totalIncome = Math.abs(income.reduce((sum, t) => sum + t.amount, 0));
        const totalExpenses = expenses.reduce((sum, t) => sum + t.amount, 0);
        const netBalance = totalIncome - totalExpenses;
        
        const incomeCount = income.length;
        const expensesCount = expenses.length;
        const averageIncome = totalIncome / incomeCount || 0;
        const averageExpense = totalExpenses / expensesCount || 0;
        
        return `
            <div class="analysis-section">
                <h3>Análise de Saldo</h3>
                <div class="detail-row">
                    <span class="detail-label">Total Recebido:</span>
                    <span class="detail-value positive">${this.formatCurrency(totalIncome)}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Total Gasto:</span>
                    <span class="detail-value negative">${this.formatCurrency(totalExpenses)}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Saldo Líquido:</span>
                    <span class="detail-value ${netBalance >= 0 ? 'positive' : 'negative'}">${this.formatCurrency(netBalance)}</span>
                </div>
            </div>
            
            <div class="analysis-section">
                <h3>Detalhes das Transações</h3>
                <div class="detail-row">
                    <span class="detail-label">Receitas (Entradas):</span>
                    <span class="detail-value">${incomeCount} transações</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Despesas (Saídas):</span>
                    <span class="detail-value">${expensesCount} transações</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Valor Médio das Receitas:</span>
                    <span class="detail-value positive">${this.formatCurrency(averageIncome)}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Valor Médio das Despesas:</span>
                    <span class="detail-value negative">${this.formatCurrency(averageExpense)}</span>
                </div>
            </div>
        `;
    }

    getAllTransactionsAnalysis() {
        const allTransactions = this.filteredTransactions
            .sort((a, b) => new Date(b.date) - new Date(a.date));
        
        return `
            <div class="analysis-section">
                <h3>Todas as Transações (${allTransactions.length})</h3>
                <div class="table-container" style="max-height: 60vh;">
                    <table>
                        <thead>
                            <tr>
                                <th>Data</th>
                                <th>Descrição</th>
                                <th>Valor</th>
                                <th>Categoria</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${allTransactions.map(t => `
                                <tr onclick="dashboard.showTransactionDetails(${JSON.stringify(t).replace(/"/g, '&quot;')})">
                                    <td>${this.formatDate(t.date)}</td>
                                    <td class="transaction-title">${t.title}</td>
                                    <td class="${t.amount > 0 ? 'negative' : 'positive'}">${this.formatCurrency(t.amount)}</td>
                                    <td><span class="category-badge">${t.category}</span></td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    getFilterDateRange() {
        const dates = this.filteredTransactions.map(t => new Date(t.date));
        const start = dates.length > 0 ? this.formatDate(new Date(Math.min(...dates))) : '-';
        const end = dates.length > 0 ? this.formatDate(new Date(Math.max(...dates))) : '-';
        
        return { start, end };
    }

    formatMonth(monthYear) {
        const [year, month] = monthYear.split('-');
        const monthNames = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
                           'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
        return `${monthNames[parseInt(month) - 1]} de ${year}`;
    }

    switchTab(tabId) {
        document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        document.querySelector(`[data-tab="${tabId}"]`).classList.add('active');
        
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(tabId).classList.add('active');
    }

    formatCurrency(value) {
        return new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        }).format(value);
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('pt-BR');
    }

    exportReport() {
        const csv = this.generateCSV();
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `relatorio_financeiro_${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    generateCSV() {
        let csv = 'Data,Descrição,Valor,Categoria\n';
        this.filteredTransactions.forEach(t => {
            csv += `"${t.date}","${t.title.replace(/"/g, '""')}",${t.amount},"${t.category}"\n`;
        });
        return csv;
    }

    clearData() {
        if (confirm('Tem certeza que deseja limpar todos os dados? Esta ação não pode ser desfeita.')) {
            this.transactions = [];
            this.filteredTransactions = [];
            localStorage.removeItem('nubankTransactions');
            
            Object.values(this.charts).forEach(chart => {
                if (chart) chart.destroy();
            });
            this.charts = {};
            
            document.getElementById('dashboard').style.display = 'none';
            document.getElementById('dataStatus').style.display = 'block';
            
            this.showStatus('Dados limpos com sucesso!', 'success');
        }
    }
}

// Inicializar dashboard quando a página carregar
let dashboard;
document.addEventListener('DOMContentLoaded', () => {
    dashboard = new DashboardFinanceiro();
});