class CurrencyConverter {
    constructor() {
        this.exchangeRates = {};
        this.history = JSON.parse(localStorage.getItem('conversionHistory')) || [];
        this.lastUpdate = null;
        this.init();
    }

    init() {
        this.loadExchangeRates();
        this.renderHistory();
        this.setupEventListeners();
        this.initChart();
    }

    setupEventListeners() {
        document.getElementById('amount').addEventListener('input', this.debounce(() => {
            if (document.getElementById('amount').value) {
                this.convertCurrency();
            }
        }, 500));

        document.getElementById('fromCurrency').addEventListener('change', () => {
            if (document.getElementById('amount').value) {
                this.convertCurrency();
            }
        });

        document.getElementById('toCurrency').addEventListener('change', () => {
            if (document.getElementById('amount').value) {
                this.convertCurrency();
            }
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

    async loadExchangeRates() {
        try {
            const response = await fetch('https://api.exchangerate-api.com/v4/latest/USD');
            if (!response.ok) {
                throw new Error('Falha ao carregar taxas de câmbio');
            }
            const data = await response.json();
            this.exchangeRates = data.rates;
            this.lastUpdate = new Date();
            this.renderPopularRates();
            this.showNotification('Taxas de câmbio atualizadas!', 'success');
        } catch (error) {
            console.error('Erro ao carregar taxas:', error);
            this.loadFallbackRates();
            this.showNotification('Usando taxas offline. Conecte-se à internet para taxas atualizadas.', 'error');
        }
    }

    loadFallbackRates() {
        this.exchangeRates = {
            USD: 1,
            EUR: 0.85,
            BRL: 5.20,
            GBP: 0.73,
            JPY: 110.0,
            CAD: 1.25,
            AUD: 1.35,
            CHF: 0.92,
            CNY: 6.45,
            ARS: 350.0
        };
        this.lastUpdate = new Date();
        this.renderPopularRates();
    }

    convertCurrency() {
        const amount = parseFloat(document.getElementById('amount').value);
        const fromCurrency = document.getElementById('fromCurrency').value;
        const toCurrency = document.getElementById('toCurrency').value;

        if (!amount || amount <= 0) {
            document.getElementById('resultSection').style.display = 'none';
            return;
        }

        this.showLoading(true);

        setTimeout(() => {
            const result = this.calculateConversion(amount, fromCurrency, toCurrency);
            this.displayResult(amount, fromCurrency, toCurrency, result);
            this.addToHistory(amount, fromCurrency, toCurrency, result);
            this.showLoading(false);
        }, 500);
    }

    calculateConversion(amount, fromCurrency, toCurrency) {
        if (fromCurrency === toCurrency) {
            return amount;
        }

        const fromRate = this.exchangeRates[fromCurrency] || 1;
        const toRate = this.exchangeRates[toCurrency] || 1;
        
        const usdAmount = amount / fromRate;
        const result = usdAmount * toRate;
        
        return result;
    }

    displayResult(amount, fromCurrency, toCurrency, result) {
        const resultSection = document.getElementById('resultSection');
        const resultAmount = document.getElementById('resultAmount');
        const exchangeRate = document.getElementById('exchangeRate');
        const lastUpdated = document.getElementById('lastUpdated');

        const formattedResult = this.formatCurrency(result, toCurrency);
        const rate = this.calculateConversion(1, fromCurrency, toCurrency);
        
        resultAmount.textContent = formattedResult;
        exchangeRate.textContent = `1 ${fromCurrency} = ${this.formatCurrency(rate, toCurrency)}`;
        lastUpdated.textContent = `Última atualização: ${this.lastUpdate.toLocaleString('pt-BR')}`;
        
        resultSection.style.display = 'block';
    }

    formatCurrency(amount, currency) {
        const currencySymbols = {
            USD: '$',
            EUR: '€',
            BRL: 'R$',
            GBP: '£',
            JPY: '¥',
            CAD: 'C$',
            AUD: 'A$',
            CHF: 'CHF',
            CNY: '¥',
            ARS: '$'
        };

        const symbol = currencySymbols[currency] || currency;
        const formatted = new Intl.NumberFormat('pt-BR', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);

        return `${symbol} ${formatted}`;
    }

    addToHistory(amount, fromCurrency, toCurrency, result) {
        const conversion = {
            id: Date.now(),
            amount,
            fromCurrency,
            toCurrency,
            result,
            timestamp: new Date().toISOString()
        };

        this.history.unshift(conversion);
        
        if (this.history.length > 20) {
            this.history = this.history.slice(0, 20);
        }

        localStorage.setItem('conversionHistory', JSON.stringify(this.history));
        this.renderHistory();
    }

    renderHistory() {
        const historyList = document.getElementById('historyList');
        
        if (this.history.length === 0) {
            historyList.innerHTML = '<div class="empty-history">Nenhuma conversão realizada ainda</div>';
            return;
        }

        historyList.innerHTML = this.history.map(item => `
            <div class="history-item" onclick="currencyConverter.loadFromHistory('${item.id}')">
                <div class="history-conversion">
                    ${this.formatCurrency(item.amount, item.fromCurrency)} → ${this.formatCurrency(item.result, item.toCurrency)}
                </div>
                <div class="history-time">
                    ${new Date(item.timestamp).toLocaleString('pt-BR')}
                </div>
            </div>
        `).join('');
    }

    loadFromHistory(id) {
        const conversion = this.history.find(item => item.id == id);
        if (conversion) {
            document.getElementById('amount').value = conversion.amount;
            document.getElementById('fromCurrency').value = conversion.fromCurrency;
            document.getElementById('toCurrency').value = conversion.toCurrency;
            this.displayResult(conversion.amount, conversion.fromCurrency, conversion.toCurrency, conversion.result);
        }
    }

    clearHistory() {
        if (confirm('Tem certeza que deseja limpar todo o histórico?')) {
            this.history = [];
            localStorage.removeItem('conversionHistory');
            this.renderHistory();
            this.showNotification('Histórico limpo com sucesso!', 'success');
        }
    }

    renderPopularRates() {
        const ratesGrid = document.getElementById('ratesGrid');
        const popularPairs = [
            { from: 'USD', to: 'BRL' },
            { from: 'EUR', to: 'BRL' },
            { from: 'GBP', to: 'BRL' },
            { from: 'BRL', to: 'USD' },
            { from: 'BRL', to: 'EUR' },
            { from: 'USD', to: 'EUR' }
        ];

        ratesGrid.innerHTML = popularPairs.map(pair => {
            const rate = this.calculateConversion(1, pair.from, pair.to);
            return `
                <div class="rate-item" onclick="currencyConverter.quickConvert('${pair.from}', '${pair.to}')">
                    <div class="rate-pair">${pair.from}/${pair.to}</div>
                    <div class="rate-value">${rate.toFixed(4)}</div>
                </div>
            `;
        }).join('');
    }

    quickConvert(fromCurrency, toCurrency) {
        document.getElementById('amount').value = '1';
        document.getElementById('fromCurrency').value = fromCurrency;
        document.getElementById('toCurrency').value = toCurrency;
        this.convertCurrency();
    }

    swapCurrencies() {
        const fromSelect = document.getElementById('fromCurrency');
        const toSelect = document.getElementById('toCurrency');
        
        const temp = fromSelect.value;
        fromSelect.value = toSelect.value;
        toSelect.value = temp;
        
        if (document.getElementById('amount').value) {
            this.convertCurrency();
        }
    }

    calculateTravel() {
        const budget = parseFloat(document.getElementById('travelBudget').value);
        const destination = document.getElementById('travelDestination').value;
        const resultDiv = document.getElementById('travelResult');

        if (!budget || budget <= 0) {
            resultDiv.innerHTML = '<div style="color: #dc3545;">Por favor, insira um orçamento válido.</div>';
            return;
        }

        const convertedAmount = this.calculateConversion(budget, 'BRL', destination);
        const currencyName = this.getCurrencyName(destination);
        
        resultDiv.innerHTML = `
            <div style="font-size: 1.2rem; margin-bottom: 1rem;">
                <strong>Poder de Compra no Destino</strong>
            </div>
            <div style="font-size: 1.5rem; color: #667eea; font-weight: bold;">
                ${this.formatCurrency(convertedAmount, destination)}
            </div>
            <div style="margin-top: 1rem; color: #666;">
                Com R$ ${budget.toLocaleString('pt-BR', {minimumFractionDigits: 2})} você terá ${this.formatCurrency(convertedAmount, destination)} em ${currencyName}
            </div>
        `;
    }

    getCurrencyName(currency) {
        const names = {
            USD: 'Dólares Americanos',
            EUR: 'Euros',
            GBP: 'Libras Esterlinas',
            JPY: 'Ienes Japoneses',
            ARS: 'Pesos Argentinos'
        };
        return names[currency] || currency;
    }

    initChart() {
        const canvas = document.getElementById('currencyChart');
        const ctx = canvas.getContext('2d');
        
        const data = this.generateMockChartData();
        this.drawChart(ctx, data, canvas.width, canvas.height);
    }

    generateMockChartData() {
        const baseRate = 5.20;
        const data = [];
        
        for (let i = 0; i < 30; i++) {
            const variation = (Math.random() - 0.5) * 0.5;
            const rate = baseRate + variation;
            data.push(rate);
        }
        
        return data;
    }

    drawChart(ctx, data, width, height) {
        ctx.clearRect(0, 0, width, height);
        
        const padding = 40;
        const chartWidth = width - 2 * padding;
        const chartHeight = height - 2 * padding;
        
        const minValue = Math.min(...data);
        const maxValue = Math.max(...data);
        const valueRange = maxValue - minValue;
        
        ctx.strokeStyle = '#667eea';
        ctx.lineWidth = 3;
        ctx.beginPath();
        
        data.forEach((value, index) => {
            const x = padding + (index / (data.length - 1)) * chartWidth;
            const y = padding + chartHeight - ((value - minValue) / valueRange) * chartHeight;
            
            if (index === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        });
        
        ctx.stroke();
        
        ctx.fillStyle = 'rgba(102, 126, 234, 0.1)';
        ctx.beginPath();
        ctx.moveTo(padding, padding + chartHeight);
        
        data.forEach((value, index) => {
            const x = padding + (index / (data.length - 1)) * chartWidth;
            const y = padding + chartHeight - ((value - minValue) / valueRange) * chartHeight;
            ctx.lineTo(x, y);
        });
        
        ctx.lineTo(padding + chartWidth, padding + chartHeight);
        ctx.closePath();
        ctx.fill();
    }

    updateChart() {
        const currency = document.getElementById('chartCurrency').value;
        const data = this.generateMockChartData();
        const canvas = document.getElementById('currencyChart');
        const ctx = canvas.getContext('2d');
        
        this.drawChart(ctx, data, canvas.width, canvas.height);
        this.showNotification(`Gráfico atualizado para ${currency}/BRL`, 'success');
    }

    showLoading(show) {
        const btnText = document.querySelector('.btn-text');
        const spinner = document.querySelector('.loading-spinner');
        const convertBtn = document.querySelector('.convert-btn');
        
        if (show) {
            btnText.style.display = 'none';
            spinner.style.display = 'block';
            convertBtn.disabled = true;
        } else {
            btnText.style.display = 'block';
            spinner.style.display = 'none';
            convertBtn.disabled = false;
        }
    }

    showNotification(message, type = 'success') {
        const notification = document.getElementById('notification');
        notification.textContent = message;
        notification.className = `notification ${type}`;
        notification.classList.add('show');

        setTimeout(() => {
            notification.classList.remove('show');
        }, 4000);
    }
}

const currencyConverter = new CurrencyConverter();

function convertCurrency() {
    currencyConverter.convertCurrency();
}

function swapCurrencies() {
    currencyConverter.swapCurrencies();
}

function quickConvert(from, to) {
    currencyConverter.quickConvert(from, to);
}

function clearHistory() {
    currencyConverter.clearHistory();
}

function calculateTravel() {
    currencyConverter.calculateTravel();
}

function updateChart() {
    currencyConverter.updateChart();
}
