document.addEventListener('DOMContentLoaded', () => {
    // Elements
    const expressionDisplay = document.getElementById('expression');
    const resultDisplay = document.getElementById('result');
    const keysContainer = document.querySelector('.calculator-keys');
    const themeDots = document.querySelectorAll('.theme-dot');
    const historyToggle = document.getElementById('history-toggle');
    const historyPanel = document.getElementById('history-panel');
    const calculatorWrapper = document.querySelector('.calculator-wrapper');
    const historyList = document.getElementById('history-list');
    const clearHistoryBtn = document.getElementById('clear-history');

    // States
    let currentInput = '0';
    let previousExpression = '';
    let isEvaluated = false;
    let history = JSON.parse(localStorage.getItem('calc-history')) || [];

    // --- Themes Changer ---
    const savedTheme = localStorage.getItem('calc-theme') || 'dark-blue';
    setTheme(savedTheme);

    themeDots.forEach(dot => {
        dot.addEventListener('click', (e) => {
            const theme = e.target.getAttribute('data-theme');
            setTheme(theme);
        });
    });

    function setTheme(theme) {
        document.body.className = ''; // Reset
        document.body.classList.add(`theme-${theme}`);
        
        themeDots.forEach(dot => {
            if (dot.getAttribute('data-theme') === theme) {
                dot.classList.add('active');
            } else {
                dot.classList.remove('active');
            }
        });
        localStorage.setItem('calc-theme', theme);
    }

    // --- History Panel ---
    historyToggle.addEventListener('click', () => {
        calculatorWrapper.classList.toggle('history-open');
    });

    function saveHistory(expr, res) {
        // Avoid duplicate entries of the same evaluation consecutively
        if (history.length > 0 && history[0].expr === expr && history[0].res === res) return;
        
        history.unshift({ expr, res });
        if (history.length > 20) history.pop(); // Keep only last 20 entries
        
        localStorage.setItem('calc-history', JSON.stringify(history));
        renderHistory();
    }

    function renderHistory() {
        if (history.length === 0) {
            historyList.innerHTML = '<p class="no-history">Belum ada riwayat perhitungan.</p>';
            return;
        }

        historyList.innerHTML = history.map((item, index) => `
            <div class="history-item" data-index="${index}">
                <div class="history-expr">${item.expr}</div>
                <div class="history-res">${formatNumber(item.res)}</div>
            </div>
        `).join('');
    }

    historyList.addEventListener('click', (e) => {
        const item = e.target.closest('.history-item');
        if (!item) return;

        const index = item.getAttribute('data-index');
        const selected = history[index];
        
        // Load selected result into the calculator
        currentInput = selected.res;
        previousExpression = '';
        isEvaluated = false;
        updateDisplay();
    });

    clearHistoryBtn.addEventListener('click', () => {
        history = [];
        localStorage.removeItem('calc-history');
        renderHistory();
    });

    // Render initially
    renderHistory();


    // --- Calculator Engine ---

    function formatNumber(numStr) {
        if (numStr === 'Error' || numStr === 'Infinity' || numStr === '-Infinity' || numStr === 'NaN') {
            return numStr;
        }
        
        const parts = numStr.split('.');
        let whole = parts[0];
        const decimal = parts[1];

        // Safe check if whole is just a sign
        if (whole === '-' || whole === '') return numStr;

        whole = parseFloat(whole).toLocaleString('id-ID');
        if (whole === 'NaN') return numStr;

        return decimal !== undefined ? `${whole},${decimal}` : whole;
    }

    function updateDisplay() {
        let formattedExpression = previousExpression
            .replace(/\*/g, ' × ')
            .replace(/\//g, ' ÷ ')
            .replace(/\+/g, ' + ')
            .replace(/-/g, ' - ')
            .replace(/%/g, ' % ');
        
        expressionDisplay.textContent = formattedExpression;
        
        if (isEvaluated || currentInput === 'Error') {
            resultDisplay.textContent = formatNumber(currentInput);
        } else {
            resultDisplay.textContent = currentInput.replace(/\./g, ',');
        }

        resultDisplay.scrollLeft = resultDisplay.scrollWidth;
    }

    function inputNumber(num) {
        if (isEvaluated) {
            currentInput = num === '.' ? '0.' : num;
            isEvaluated = false;
        } else {
            if (num === '.' && currentInput.includes('.')) return;
            if (currentInput === '0' && num !== '.') {
                currentInput = num;
            } else {
                currentInput += num;
            }
        }
        updateDisplay();
    }

    function inputOperator(op) {
        if (isEvaluated) {
            previousExpression = currentInput + op;
            currentInput = '0';
            isEvaluated = false;
        } else {
            if (currentInput === '0' && previousExpression.length > 0) {
                const lastChar = previousExpression.trim().slice(-1);
                if (['+', '-', '*', '/', '%'].includes(lastChar)) {
                    previousExpression = previousExpression.slice(0, -1) + op;
                }
            } else {
                // If there's an active input, add it
                previousExpression += currentInput + op;
                currentInput = '0';
            }
        }
        updateDisplay();
    }

    function clearAll() {
        currentInput = '0';
        previousExpression = '';
        isEvaluated = false;
        updateDisplay();
    }

    function deleteLast() {
        if (isEvaluated) {
            clearAll();
            return;
        }
        
        if (currentInput.length > 1) {
            currentInput = currentInput.slice(0, -1);
            if (currentInput === '-') currentInput = '0';
        } else {
            currentInput = '0';
        }
        updateDisplay();
    }

    // --- Advanced Operations ---

    function calculateSquare() {
        const val = parseFloat(currentInput);
        if (isNaN(val)) return;
        
        const res = val * val;
        previousExpression = `sqr(${formatNumber(currentInput)})`;
        currentInput = parseFloat(res.toFixed(10)).toString();
        isEvaluated = true;
        
        saveHistory(previousExpression, currentInput);
        updateDisplay();
    }

    function calculateSqrt() {
        const val = parseFloat(currentInput);
        if (isNaN(val)) return;
        
        if (val < 0) {
            currentInput = 'Error';
            previousExpression = `√(${formatNumber(currentInput)})`;
        } else {
            const res = Math.sqrt(val);
            previousExpression = `√(${formatNumber(currentInput)})`;
            currentInput = parseFloat(res.toFixed(10)).toString();
        }
        isEvaluated = true;
        
        saveHistory(previousExpression, currentInput);
        updateDisplay();
    }

    function toggleSign() {
        if (currentInput === '0') return;
        if (currentInput.startsWith('-')) {
            currentInput = currentInput.slice(1);
        } else {
            currentInput = '-' + currentInput;
        }
        updateDisplay();
    }

    function evaluate() {
        if (previousExpression === '') return;

        let fullExpression = previousExpression + currentInput;
        
        const lastChar = fullExpression.slice(-1);
        if (['+', '-', '*', '/', '%'].includes(lastChar)) {
            fullExpression = fullExpression.slice(0, -1);
        }

        let evaluatedResult;
        try {
            if (/^[0-9.+\-*/%() ]+$/.test(fullExpression)) {
                if (/\/0(?!\.[0-9])/.test(fullExpression)) {
                    currentInput = 'Error';
                } else {
                    evaluatedResult = new Function(`return (${fullExpression})`)();
                    if (Number.isFinite(evaluatedResult)) {
                        currentInput = parseFloat(evaluatedResult.toFixed(10)).toString();
                    } else {
                        currentInput = 'Error';
                    }
                }
            } else {
                currentInput = 'Error';
            }
        } catch (error) {
            currentInput = 'Error';
        }

        // Save entry if not error
        if (currentInput !== 'Error') {
            saveHistory(fullExpression + ' =', currentInput);
        }

        previousExpression = fullExpression + ' =';
        isEvaluated = true;
        updateDisplay();
    }

    // Keyboard support
    document.addEventListener('keydown', (e) => {
        const key = e.key;

        const simulateClick = (id) => {
            const btn = document.getElementById(id);
            if (btn) {
                btn.classList.add('active');
                btn.click();
                setTimeout(() => btn.classList.remove('active'), 100);
            }
        };

        if (key >= '0' && key <= '9') {
            simulateClick(`key-${key}`);
        } else if (key === '.') {
            simulateClick('key-decimal');
        } else if (key === '+') {
            simulateClick('key-add');
        } else if (key === '-') {
            simulateClick('key-subtract');
        } else if (key === '*') {
            simulateClick('key-multiply');
        } else if (key === '/') {
            simulateClick('key-divide');
        } else if (key === '%') {
            simulateClick('key-mod');
        } else if (key === 'Enter' || key === '=') {
            e.preventDefault();
            simulateClick('key-equals');
        } else if (key === 'Backspace') {
            simulateClick('key-delete');
        } else if (key === 'Escape') {
            simulateClick('key-clear');
        } else if (key.toLowerCase() === 'h') {
            simulateClick('history-toggle');
        }
    });

    // Click handler for keys
    keysContainer.addEventListener('click', (e) => {
        const key = e.target.closest('.key');
        if (!key) return;

        const val = key.getAttribute('data-val');
        const action = key.getAttribute('data-action');

        if (val !== null) {
            if (action === 'operator') {
                inputOperator(val);
            } else {
                inputNumber(val);
            }
        } else if (action === 'clear') {
            clearAll();
        } else if (action === 'delete') {
            deleteLast();
        } else if (action === 'square') {
            calculateSquare();
        } else if (action === 'sqrt') {
            calculateSqrt();
        } else if (action === 'negate') {
            toggleSign();
        } else if (action === 'calculate') {
            evaluate();
        }
    });
});
