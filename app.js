// Инициализация Telegram Web App
const tg = window.Telegram.WebApp;
tg.expand();

// Состояние приложения
const state = {
    links: [],
    totalClicks: 0,
    theme: 'light'
};

// DOM элементы
const elements = {
    urlInput: document.getElementById('urlInput'),
    customAlias: document.getElementById('customAlias'),
    expirySelect: document.getElementById('expirySelect'),
    shortenBtn: document.getElementById('shortenBtn'),
    progressBar: document.getElementById('progressBar'),
    resultSection: document.getElementById('resultSection'),
    shortUrlOutput: document.getElementById('shortUrlOutput'),
    copyBtn: document.getElementById('copyBtn'),
    clicksCount: document.getElementById('clicksCount'),
    expiryDate: document.getElementById('expiryDate'),
    shareBtn: document.getElementById('shareBtn'),
    qrBtn: document.getElementById('qrBtn'),
    newLinkBtn: document.getElementById('newLinkBtn'),
    historyList: document.getElementById('historyList'),
    clearHistoryBtn: document.getElementById('clearHistoryBtn'),
    totalLinks: document.getElementById('totalLinks'),
    totalClicks: document.getElementById('totalClicks'),
    qrModal: document.getElementById('qrModal'),
    qrPlaceholder: document.getElementById('qrPlaceholder'),
    closeQrModal: document.getElementById('closeQrModal'),
    notification: document.getElementById('notification'),
    notificationText: document.getElementById('notificationText'),
    themeToggle: document.getElementById('themeToggle'),
    aboutBtn: document.getElementById('aboutBtn'),
    helpBtn: document.getElementById('helpBtn'),
    donateBtn: document.getElementById('donateBtn')
};

// Инициализация приложения
function initApp() {
    loadState();
    setupEventListeners();
    updateStats();
    renderHistory();
    
    // Устанавливаем тему из Telegram
    if (tg.colorScheme === 'dark') {
        setTheme('dark');
    }
}

// Загрузка состояния из localStorage
function loadState() {
    const savedState = localStorage.getItem('quicklink_state');
    if (savedState) {
        const parsed = JSON.parse(savedState);
        state.links = parsed.links || [];
        state.totalClicks = parsed.totalClicks || 0;
    }
}

// Сохранение состояния в localStorage
function saveState() {
    localStorage.setItem('quicklink_state', JSON.stringify(state));
}

// Настройка обработчиков событий
function setupEventListeners() {
    // Создание короткой ссылки
    elements.shortenBtn.addEventListener('click', shortenUrl);
    
    // Копирование ссылки
    elements.copyBtn.addEventListener('click', copyToClipboard);
    
    // Поделиться ссылкой
    elements.shareBtn.addEventListener('click', shareLink);
    
    // Показать QR-код
    elements.qrBtn.addEventListener('click', showQrCode);
    
    // Новая ссылка
    elements.newLinkBtn.addEventListener('click', resetForm);
    
    // Очистка истории
    elements.clearHistoryBtn.addEventListener('click', clearHistory);
    
    // Закрытие модального окна QR-кода
    elements.closeQrModal.addEventListener('click', () => {
        elements.qrModal.classList.add('hidden');
    });
    
    // Переключение темы
    elements.themeToggle.addEventListener('click', toggleTheme);
    
    // Кнопки футера
    elements.aboutBtn.addEventListener('click', showAbout);
    elements.helpBtn.addEventListener('click', showHelp);
    elements.donateBtn.addEventListener('click', showDonate);
    
    // Закрытие модального окна при клике вне его
    elements.qrModal.addEventListener('click', (e) => {
        if (e.target === elements.qrModal) {
            elements.qrModal.classList.add('hidden');
        }
    });
    
    // Ввод по Enter
    elements.urlInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') shortenUrl();
    });
}

// Создание короткой ссылки (имитация)
async function shortenUrl() {
    const url = elements.urlInput.value.trim();
    const alias = elements.customAlias.value.trim();
    const expiry = elements.expirySelect.value;
    
    if (!url) {
        showNotification('Пожалуйста, введите URL', 'warning');
        elements.urlInput.focus();
        return;
    }
    
    if (!isValidUrl(url)) {
        showNotification('Введите корректный URL', 'warning');
        return;
    }
    
    // Показать прогресс бар
    elements.progressBar.classList.remove('hidden');
    
    // Имитация запроса к API
    setTimeout(() => {
        const shortCode = alias || generateShortCode();
        const shortUrl = `https://quicklink.ru/${shortCode}`;
        
        // Создаем объект ссылки
        const link = {
            id: Date.now(),
            originalUrl: url,
            shortUrl: shortUrl,
            shortCode: shortCode,
            clicks: 0,
            createdAt: new Date().toISOString(),
            expiresAt: calculateExpiry(expiry),
            alias: alias || null
        };
        
        // Добавляем в историю
        state.links.unshift(link);
        
        // Показываем результат
        showResult(link);
        
        // Обновляем статистику и историю
        updateStats();
        renderHistory();
        saveState();
        
        // Скрываем прогресс бар
        elements.progressBar.classList.add('hidden');
        
        showNotification('Ссылка успешно создана!');
    }, 1500);
}

// Показать результат
function showResult(link) {
    elements.shortUrlOutput.value = link.shortUrl;
    elements.clicksCount.textContent = link.clicks;
    
    if (link.expiresAt) {
        const expiryDate = new Date(link.expiresAt).toLocaleDateString('ru-RU');
        elements.expiryDate.textContent = expiryDate;
    } else {
        elements.expiryDate.textContent = 'Никогда';
    }
    
    elements.resultSection.classList.remove('hidden');
    elements.resultSection.scrollIntoView({ behavior: 'smooth' });
}

// Сброс формы
function resetForm() {
    elements.urlInput.value = '';
    elements.customAlias.value = '';
    elements.expirySelect.value = 'never';
    elements.resultSection.classList.add('hidden');
    elements.urlInput.focus();
}

// Копирование в буфер обмена
async function copyToClipboard() {
    try {
        await navigator.clipboard.writeText(elements.shortUrlOutput.value);
        showNotification('Ссылка скопирована в буфер обмена!');
    } catch (err) {
        // Fallback для старых браузеров
        elements.shortUrlOutput.select();
        document.execCommand('copy');
        showNotification('Ссылка скопирована!');
    }
}

// Поделиться ссылкой
function shareLink() {
    const url = elements.shortUrlOutput.value;
    const text = `Сокращенная ссылка: ${url}`;
    
    if (navigator.share) {
        navigator.share({
            title: 'Моя короткая ссылка',
            text: text,
            url: url
        });
    } else {
        // Fallback для Telegram
        tg.showPopup({
            title: 'Поделиться ссылкой',
            message: text,
            buttons: [
                { type: 'ok' }
            ]
        });
    }
}

// Показать QR-код
function showQrCode() {
    const url = elements.shortUrlOutput.value;
    
    // Очищаем контейнер
    elements.qrPlaceholder.innerHTML = '';
    
    // Имитация генерации QR-кода
    // В реальном приложении здесь был бы вызов API генерации QR-кода
    const qrText = document.createElement('p');
    qrText.textContent = `QR-код для: ${url}`;
    qrText.style.marginTop = '20px';
    qrText.style.color = 'var(--text-secondary)';
    
    elements.qrPlaceholder.appendChild(qrText);
    
    // Показываем модальное окно
    elements.qrModal.classList.remove('hidden');
}

// Рендер истории
function renderHistory() {
    if (state.links.length === 0) {
        elements.historyList.innerHTML = `
            <div class="empty-history">
                <i class="fas fa-link-slash"></i>
                <p>Здесь появятся ваши созданные ссылки</p>
            </div>
        `;
        return;
    }
    
    elements.historyList.innerHTML = state.links.map(link => `
        <div class="history-item" data-id="${link.id}">
            <div class="history-info">
                <div class="history-url">${link.shortUrl}</div>
                <div class="history-original" title="${link.originalUrl}">
                    ${truncateUrl(link.originalUrl, 50)}
                </div>
            </div>
            <div class="history-actions">
                <button class="btn-icon copy-history" title="Копировать">
                    <i class="far fa-copy"></i>
                </button>
                <button class="btn-icon delete-history" title="Удалить">
                    <i class="far fa-trash-alt"></i>
                </button>
            </div>
        </div>
    `).join('');
    
    // Добавляем обработчики для кнопок в истории
    document.querySelectorAll('.copy-history').forEach(btn => {
        btn.addEventListener('click', function() {
            const id = parseInt(this.closest('.history-item').dataset.id);
            const link = state.links.find(l => l.id === id);
            if (link) {
                navigator.clipboard.writeText(link.shortUrl);
                showNotification('Ссылка скопирована!');
            }
        });
    });
    
    document.querySelectorAll('.delete-history').forEach(btn => {
        btn.addEventListener('click', function() {
            const id = parseInt(this.closest('.history-item').dataset.id);
            deleteLink(id);
        });
    });
}

// Удаление ссылки
function deleteLink(id) {
    if (confirm('Удалить эту ссылку?')) {
        state.links = state.links.filter(link => link.id !== id);
        renderHistory();
        updateStats();
        saveState();
        showNotification('Ссылка удалена');
    }
}

// Очистка истории
function clearHistory() {
    if (state.links.length === 0) return;
    
    if (confirm('Очистить всю историю ссылок?')) {
        state.links = [];
        renderHistory();
        updateStats();
        saveState();
        showNotification('История очищена');
    }
}

// Обновление статистики
function updateStats() {
    elements.totalLinks.textContent = state.links.length;
    
    const totalClicks = state.links.reduce((sum, link) => sum + link.clicks, 0);
    state.totalClicks = totalClicks;
    elements.totalClicks.textContent = totalClicks;
}

// Переключение темы
function toggleTheme() {
    const newTheme = state.theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    
    // Анимация иконки
    const icon = elements.themeToggle.querySelector('i');
    icon.style.transform = 'rotate(360deg)';
    icon.style.transition = 'transform 0.5s ease';
    
    setTimeout(() => {
        icon.style.transform = 'rotate(0deg)';
        icon.className = newTheme === 'light' ? 'fas fa-moon' : 'fas fa-sun';
    }, 500);
}

// Установка темы
function setTheme(theme) {
    state.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    saveState();
}

// Показать уведомление
function showNotification(message, type = 'success') {
    elements.notificationText.textContent = message;
    
    // Устанавливаем цвет в зависимости от типа
    const notification = elements.notification;
    if (type === 'warning') {
        notification.style.borderLeftColor = 'var(--warning-color)';
    } else if (type === 'error') {
        notification.style.borderLeftColor = 'var(--danger-color)';
    } else {
        notification.style.borderLeftColor = 'var(--secondary-color)';
    }
    
    elements.notification.classList.remove('hidden');
    
    // Автоматическое скрытие
    setTimeout(() => {
        elements.notification.classList.add('hidden');
    }, 3000);
}

// Вспомогательные функции
function isValidUrl(string) {
    try {
        new URL(string);
        return true;
    } catch (_) {
        return false;
    }
}

function generateShortCode() {
    return Math.random().toString(36).substring(2, 8);
}

function calculateExpiry(expiry) {
    if (expiry === 'never') return null;
    
    const now = new Date();
    switch (expiry) {
        case '1h':
            now.setHours(now.getHours() + 1);
            break;
        case '24h':
            now.setHours(now.getHours() + 24);
            break;
        case '7d':
            now.setDate(now.getDate() + 7);
            break;
        case '30d':
            now.setDate(now.getDate() + 30);
            break;
    }
    
    return now.toISOString();
}

function truncateUrl(url, maxLength) {
    return url.length > maxLength ? url.substring(0, maxLength) + '...' : url;
}

// Информационные функции
function showAbout() {
    tg.showPopup({
        title: 'О приложении',
        message: 'QuickLink - современный клипер для создания коротких ссылок прямо в Telegram. Создавайте, делитесь и отслеживайте свои ссылки легко и быстро!',
        buttons: [{ type: 'ok' }]
    });
}

function showHelp() {
    tg.showPopup({
        title: 'Помощь',
        message: '1. Вставьте длинный URL в поле ввода\n2. Настройте псевдоним и срок действия (опционально)\n3. Нажмите "Сократить ссылку"\n4. Копируйте, делитесь или создавайте QR-код',
        buttons: [{ type: 'ok' }]
    });
}

function showDonate() {
    tg.openInvoice('your-invoice-link'); // Здесь нужна ссылка на инвойс
}

// Инициализация приложения при загрузке
document.addEventListener('DOMContentLoaded', initApp);