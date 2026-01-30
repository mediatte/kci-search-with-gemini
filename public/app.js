const API_BASE = '/api';

let currentPage = 1;
let currentTotal = 0;
let currentSearchParams = {};

const elements = {
    keywordInput: document.getElementById('keywordInput'),
    titleInput: document.getElementById('titleInput'),
    authorInput: document.getElementById('authorInput'),
    yearInput: document.getElementById('yearInput'),
    countInput: document.getElementById('countInput'),
    searchBtn: document.getElementById('searchBtn'),
    filterToggle: document.getElementById('filterToggle'),
    filterPanel: document.getElementById('filterPanel'),
    resultsSection: document.getElementById('resultsSection'),
    resultsHeader: document.getElementById('resultsHeader'),
    resultsCount: document.getElementById('resultsCount'),
    resultsGrid: document.getElementById('resultsGrid'),
    loading: document.getElementById('loading'),
    error: document.getElementById('error'),
    errorMessage: document.getElementById('errorMessage'),
    pagination: document.getElementById('pagination'),
    prevBtn: document.getElementById('prevBtn'),
    nextBtn: document.getElementById('nextBtn'),
    pageInfo: document.getElementById('pageInfo'),
    modal: document.getElementById('modal'),
    modalOverlay: document.getElementById('modalOverlay'),
    modalClose: document.getElementById('modalClose'),
    modalBody: document.getElementById('modalBody'),
    settingsBtn: document.getElementById('settingsBtn'),
    settingsModal: document.getElementById('settingsModal'),
    settingsOverlay: document.getElementById('settingsOverlay'),
    settingsClose: document.getElementById('settingsClose'),
    kciApiKeyInput: document.getElementById('kciApiKeyInput'),
    toggleKciApiKey: document.getElementById('toggleKciApiKey'),
    saveKciApiKey: document.getElementById('saveKciApiKey'),
    clearKciApiKey: document.getElementById('clearKciApiKey'),
    kciApiKeyFeedback: document.getElementById('kciApiKeyFeedback'),
    geminiApiKeyInput: document.getElementById('geminiApiKeyInput'),
    toggleGeminiApiKey: document.getElementById('toggleGeminiApiKey'),
    saveGeminiApiKey: document.getElementById('saveGeminiApiKey'),
    clearGeminiApiKey: document.getElementById('clearGeminiApiKey'),
    geminiApiKeyFeedback: document.getElementById('geminiApiKeyFeedback'),
    historyBtn: document.getElementById('historyBtn'),
    historyPanel: document.getElementById('historyPanel'),
    closeHistory: document.getElementById('closeHistory'),
    historyContent: document.getElementById('historyContent'),
    clearHistory: document.getElementById('clearHistory')
};

function init() {
    elements.searchBtn.addEventListener('click', handleSearch);
    elements.keywordInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleSearch();
    });
    
    elements.filterToggle.addEventListener('click', toggleFilters);
    
    elements.prevBtn.addEventListener('click', () => changePage(-1));
    elements.nextBtn.addEventListener('click', () => changePage(1));
    
    elements.modalClose.addEventListener('click', closeModal);
    elements.modalOverlay.addEventListener('click', closeModal);
    
    elements.settingsBtn.addEventListener('click', openSettings);
    elements.settingsClose.addEventListener('click', closeSettings);
    elements.settingsOverlay.addEventListener('click', closeSettings);
    elements.toggleKciApiKey.addEventListener('click', () => toggleApiKeyVisibility('kci'));
    elements.saveKciApiKey.addEventListener('click', () => saveApiKeyToStorage('kci'));
    elements.clearKciApiKey.addEventListener('click', () => clearApiKeyFromStorage('kci'));
    elements.toggleGeminiApiKey.addEventListener('click', () => toggleApiKeyVisibility('gemini'));
    elements.saveGeminiApiKey.addEventListener('click', () => saveApiKeyToStorage('gemini'));
    elements.clearGeminiApiKey.addEventListener('click', () => clearApiKeyFromStorage('gemini'));
    
    elements.historyBtn.addEventListener('click', toggleHistory);
    elements.closeHistory.addEventListener('click', toggleHistory);
    elements.clearHistory.addEventListener('click', clearAllHistory);
    
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (elements.modal.classList.contains('active')) {
                closeModal();
            } else if (elements.settingsModal.classList.contains('active')) {
                closeSettings();
            } else if (elements.historyPanel.classList.contains('active')) {
                toggleHistory();
            }
        }
    });
    
    loadApiKeys();
    loadHistory();
}

function toggleFilters() {
    elements.filterPanel.classList.toggle('active');
}

async function handleSearch() {
    currentPage = 1;
    await performSearch();
}

async function performSearch() {
    const params = {
        keyword: elements.keywordInput.value.trim(),
        title: elements.titleInput.value.trim(),
        author: elements.authorInput.value.trim(),
        pubYear: elements.yearInput.value.trim(),
        displayCount: elements.countInput.value,
        page: currentPage
    };
    
    if (!params.keyword && !params.title && !params.author && !params.pubYear) {
        showError('Please enter at least one search term');
        return;
    }
    
    currentSearchParams = params;
    
    showLoading();
    hideError();
    hideResults();
    
    try {
        const kciApiKey = localStorage.getItem('kci_api_key');
        const headers = {};
        
        if (kciApiKey) {
            headers['X-KCI-API-Key'] = kciApiKey;
        }
        
        const queryString = new URLSearchParams(
            Object.entries(params).filter(([_, v]) => v)
        ).toString();
        
        const response = await fetch(`${API_BASE}/search?${queryString}`, { headers });
        const data = await response.json();
        
        if (!response.ok || !data.success) {
            throw new Error(data.error || 'Search failed');
        }
        
        currentTotal = data.total;
        displayResults(data);
        
    } catch (error) {
        console.error('Search error:', error);
        showError(error.message || 'Failed to search articles. Please try again.');
    } finally {
        hideLoading();
    }
}

function displayResults(data) {
    const { articles, total, page, displayCount } = data;
    
    if (articles.length === 0) {
        showError('No articles found. Try different search terms.');
        return;
    }
    
    elements.resultsCount.textContent = `${total.toLocaleString()} result${total !== 1 ? 's' : ''}`;
    elements.resultsHeader.classList.add('active');
    
    elements.resultsGrid.innerHTML = '';
    
    articles.forEach((article, index) => {
        const card = createArticleCard(article, index);
        elements.resultsGrid.appendChild(card);
    });
    
    updatePagination(page, displayCount, total);
    showResults();
}

function createArticleCard(article, index) {
    const card = document.createElement('div');
    card.className = 'article-card';
    card.style.animationDelay = `${index * 0.05}s`;
    
    const { journalInfo, articleInfo } = article;
    
    const title = articleInfo.title || 'Untitled';
    const authors = articleInfo.authors?.length > 0 
        ? articleInfo.authors.join(', ') 
        : 'Unknown author';
    const abstract = articleInfo.abstract || 'No abstract available';
    const keywords = articleInfo.keywords || [];
    const citationCount = articleInfo.citationCount || 0;
    const year = journalInfo.pubYear || '';
    const journal = journalInfo.journalName || '';
    
    card.innerHTML = `
        <div class="article-header">
            <h3 class="article-title">${escapeHtml(title)}</h3>
            <div class="article-meta">
                ${year ? `<span class="article-meta-item">📅 ${escapeHtml(year)}</span>` : ''}
                ${journal ? `<span class="article-meta-item">📚 ${escapeHtml(journal)}</span>` : ''}
            </div>
        </div>
        <div class="article-authors">${escapeHtml(authors)}</div>
        <div class="article-abstract">${escapeHtml(abstract)}</div>
        <div class="article-footer">
            <div class="article-keywords">
                ${keywords.slice(0, 4).map(kw => 
                    `<span class="keyword-tag">${escapeHtml(kw)}</span>`
                ).join('')}
            </div>
            <div class="article-actions">
                ${citationCount > 0 ? `
                    <div class="citation-badge">
                        📊 ${citationCount} citation${citationCount !== 1 ? 's' : ''}
                    </div>
                ` : ''}
                <button class="infographic-btn" data-index="${index}">
                    📊 Generate Infographic
                </button>
            </div>
        </div>
        <div class="infographic-container" id="infographic-${index}"></div>
    `;
    
    card.addEventListener('click', () => showArticleModal(article));
    
    const infographicBtn = card.querySelector('.infographic-btn');
    infographicBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        generateInfographic(abstract, index, { title, authors, journal, year });
    });
    
    return card;
}

function showArticleModal(article) {
    const { journalInfo, articleInfo, referenceInfo } = article;
    
    const title = articleInfo.title || 'Untitled';
    const authors = articleInfo.authors?.length > 0 
        ? articleInfo.authors.join(', ') 
        : 'Unknown author';
    const abstract = articleInfo.abstract || 'No abstract available';
    const keywords = articleInfo.keywords || [];
    const doi = articleInfo.doi || '';
    const citationCount = articleInfo.citationCount || 0;
    
    const journal = journalInfo.journalName || 'Unknown';
    const publisher = journalInfo.publisher || 'Unknown';
    const year = journalInfo.pubYear || 'Unknown';
    const volume = journalInfo.volume || '';
    const issue = journalInfo.issue || '';
    const issn = journalInfo.issn || '';
    
    const references = referenceInfo || [];
    
    elements.modalBody.innerHTML = `
        <h2 class="modal-article-title">${escapeHtml(title)}</h2>
        
        <div class="modal-section">
            <div class="modal-meta-grid">
                <div class="modal-meta-item">
                    <div class="modal-meta-label">Authors</div>
                    <div class="modal-meta-value">${escapeHtml(authors)}</div>
                </div>
                <div class="modal-meta-item">
                    <div class="modal-meta-label">Journal</div>
                    <div class="modal-meta-value">${escapeHtml(journal)}</div>
                </div>
                <div class="modal-meta-item">
                    <div class="modal-meta-label">Publisher</div>
                    <div class="modal-meta-value">${escapeHtml(publisher)}</div>
                </div>
                <div class="modal-meta-item">
                    <div class="modal-meta-label">Year</div>
                    <div class="modal-meta-value">${escapeHtml(year)}</div>
                </div>
                ${volume ? `
                    <div class="modal-meta-item">
                        <div class="modal-meta-label">Volume</div>
                        <div class="modal-meta-value">${escapeHtml(volume)}</div>
                    </div>
                ` : ''}
                ${issue ? `
                    <div class="modal-meta-item">
                        <div class="modal-meta-label">Issue</div>
                        <div class="modal-meta-value">${escapeHtml(issue)}</div>
                    </div>
                ` : ''}
                ${issn ? `
                    <div class="modal-meta-item">
                        <div class="modal-meta-label">ISSN</div>
                        <div class="modal-meta-value">${escapeHtml(issn)}</div>
                    </div>
                ` : ''}
                ${citationCount > 0 ? `
                    <div class="modal-meta-item">
                        <div class="modal-meta-label">Citations</div>
                        <div class="modal-meta-value">${citationCount}</div>
                    </div>
                ` : ''}
            </div>
        </div>
        
        ${abstract ? `
            <div class="modal-section">
                <h3 class="modal-section-title">Abstract</h3>
                <div class="modal-abstract">${escapeHtml(abstract)}</div>
            </div>
        ` : ''}
        
        ${keywords.length > 0 ? `
            <div class="modal-section">
                <h3 class="modal-section-title">Keywords</h3>
                <div class="modal-keywords">
                    ${keywords.map(kw => 
                        `<span class="modal-keyword-tag">${escapeHtml(kw)}</span>`
                    ).join('')}
                </div>
            </div>
        ` : ''}
        
        ${doi ? `
            <div class="modal-section">
                <h3 class="modal-section-title">DOI</h3>
                <a href="${escapeHtml(doi)}" target="_blank" rel="noopener noreferrer" class="reference-doi">
                    ${escapeHtml(doi)}
                </a>
            </div>
        ` : ''}
        
        ${references.length > 0 ? `
            <div class="modal-section">
                <h3 class="modal-section-title">References (${references.length})</h3>
                <div class="modal-references">
                    ${references.slice(0, 10).map(ref => `
                        <div class="reference-item">
                            ${escapeHtml(ref.citation || 'No citation text')}
                            ${ref.doi ? `
                                <a href="${escapeHtml(ref.doi)}" target="_blank" rel="noopener noreferrer" class="reference-doi">
                                    ${escapeHtml(ref.doi)}
                                </a>
                            ` : ''}
                        </div>
                    `).join('')}
                    ${references.length > 10 ? `
                        <div class="reference-item" style="text-align: center; font-style: italic;">
                            ... and ${references.length - 10} more references
                        </div>
                    ` : ''}
                </div>
            </div>
        ` : ''}
    `;
    
    elements.modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeModal() {
    elements.modal.classList.remove('active');
    document.body.style.overflow = '';
}

function updatePagination(page, displayCount, total) {
    const totalPages = Math.ceil(total / displayCount);
    
    elements.pageInfo.textContent = `Page ${page} of ${totalPages}`;
    
    elements.prevBtn.disabled = page <= 1;
    elements.nextBtn.disabled = page >= totalPages;
    
    elements.pagination.classList.add('active');
}

async function changePage(delta) {
    currentPage += delta;
    await performSearch();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function showLoading() {
    elements.loading.classList.add('active');
}

function hideLoading() {
    elements.loading.classList.remove('active');
}

function showError(message) {
    elements.errorMessage.textContent = message;
    elements.error.classList.add('active');
}

function hideError() {
    elements.error.classList.remove('active');
}

function showResults() {
    elements.resultsSection.style.display = 'block';
}

function hideResults() {
    elements.resultsHeader.classList.remove('active');
    elements.resultsGrid.innerHTML = '';
    elements.pagination.classList.remove('active');
}

async function generateInfographic(abstract, index, articleMeta = {}) {
    const container = document.getElementById(`infographic-${index}`);
    const btn = document.querySelector(`[data-index="${index}"]`);
    
    if (container.classList.contains('active')) {
        container.classList.remove('active');
        container.innerHTML = '';
        btn.textContent = '📊 Generate Infographic';
        return;
    }
    
    if (!abstract || abstract === 'No abstract available') {
        container.innerHTML = '<div class="infographic-error">No abstract available to generate infographic</div>';
        container.classList.add('active');
        return;
    }
    
    btn.textContent = '⏳ Generating...';
    btn.disabled = true;
    container.innerHTML = '<div class="infographic-loading">Generating infographic with AI...</div>';
    container.classList.add('active');
    
    try {
        const apiKey = localStorage.getItem('gemini_api_key');
        const headers = {
            'Content-Type': 'application/json'
        };
        
        if (apiKey) {
            headers['X-API-Key'] = apiKey;
        }
        
        const response = await fetch(`${API_BASE}/generate-infographic`, {
            method: 'POST',
            headers,
            body: JSON.stringify({ abstract })
        });
        
        const data = await response.json();
        
        if (!response.ok || !data.success) {
            throw new Error(data.error || 'Failed to generate infographic');
        }
        
        if (data.image) {
            container.innerHTML = `<div class="infographic-content"><img src="${data.image}" alt="Generated Infographic" style="max-width: 100%; height: auto; border-radius: 8px;"></div>`;
            saveInfographicToHistory(data.image, abstract, articleMeta);
        } else if (data.infographic) {
            container.innerHTML = `<div class="infographic-content">${formatInfographic(data.infographic)}</div>`;
        }
        btn.textContent = '✓ Hide Infographic';
        
    } catch (error) {
        console.error('Infographic generation error:', error);
        container.innerHTML = `<div class="infographic-error">${escapeHtml(error.message)}</div>`;
        btn.textContent = '📊 Generate Infographic';
    } finally {
        btn.disabled = false;
    }
}

function formatInfographic(text) {
    return escapeHtml(text)
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\n- /g, '\n• ')
        .replace(/\n/g, '<br>');
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function openSettings() {
    elements.settingsModal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeSettings() {
    elements.settingsModal.classList.remove('active');
    document.body.style.overflow = '';
    elements.kciApiKeyFeedback.className = 'settings-feedback';
    elements.geminiApiKeyFeedback.className = 'settings-feedback';
}

function toggleApiKeyVisibility(type) {
    const input = type === 'kci' ? elements.kciApiKeyInput : elements.geminiApiKeyInput;
    if (input.type === 'password') {
        input.type = 'text';
    } else {
        input.type = 'password';
    }
}

function saveApiKeyToStorage(type) {
    const input = type === 'kci' ? elements.kciApiKeyInput : elements.geminiApiKeyInput;
    const feedbackEl = type === 'kci' ? elements.kciApiKeyFeedback : elements.geminiApiKeyFeedback;
    const storageKey = type === 'kci' ? 'kci_api_key' : 'gemini_api_key';
    const keyName = type === 'kci' ? 'KCI API key' : 'Gemini API key';
    
    const apiKey = input.value.trim();
    
    if (!apiKey) {
        showApiKeyFeedback(type, `Please enter ${keyName}`, 'error');
        return;
    }
    
    try {
        localStorage.setItem(storageKey, apiKey);
        showApiKeyFeedback(type, `${keyName} saved successfully!`, 'success');
        setTimeout(() => {
            feedbackEl.className = 'settings-feedback';
        }, 3000);
    } catch (error) {
        showApiKeyFeedback(type, `Failed to save ${keyName}`, 'error');
    }
}

function clearApiKeyFromStorage(type) {
    const input = type === 'kci' ? elements.kciApiKeyInput : elements.geminiApiKeyInput;
    const feedbackEl = type === 'kci' ? elements.kciApiKeyFeedback : elements.geminiApiKeyFeedback;
    const storageKey = type === 'kci' ? 'kci_api_key' : 'gemini_api_key';
    const keyName = type === 'kci' ? 'KCI API key' : 'Gemini API key';
    
    input.value = '';
    localStorage.removeItem(storageKey);
    showApiKeyFeedback(type, `${keyName} cleared`, 'success');
    setTimeout(() => {
        feedbackEl.className = 'settings-feedback';
    }, 2000);
}

function loadApiKeys() {
    const kciApiKey = localStorage.getItem('kci_api_key');
    if (kciApiKey) {
        elements.kciApiKeyInput.value = kciApiKey;
    }
    
    const geminiApiKey = localStorage.getItem('gemini_api_key');
    if (geminiApiKey) {
        elements.geminiApiKeyInput.value = geminiApiKey;
    }
}

function showApiKeyFeedback(type, message, feedbackType) {
    const feedbackEl = type === 'kci' ? elements.kciApiKeyFeedback : elements.geminiApiKeyFeedback;
    feedbackEl.textContent = message;
    feedbackEl.className = `settings-feedback ${feedbackType}`;
}

function toggleHistory() {
    elements.historyPanel.classList.toggle('active');
}

function saveInfographicToHistory(imageData, abstract, articleMeta) {
    const history = getInfographicHistory();
    
    const historyItem = {
        image: imageData,
        abstract: abstract.substring(0, 150) + (abstract.length > 150 ? '...' : ''),
        title: articleMeta.title || 'Untitled',
        authors: articleMeta.authors || 'Unknown',
        journal: articleMeta.journal || '',
        year: articleMeta.year || '',
        timestamp: new Date().toISOString()
    };
    
    history.unshift(historyItem);
    
    const maxHistoryItems = 20;
    if (history.length > maxHistoryItems) {
        history.splice(maxHistoryItems);
    }
    
    localStorage.setItem('infographic_history', JSON.stringify(history));
    renderHistory();
}

function getInfographicHistory() {
    try {
        const history = localStorage.getItem('infographic_history');
        return history ? JSON.parse(history) : [];
    } catch {
        return [];
    }
}

function loadHistory() {
    renderHistory();
}

function renderHistory() {
    const history = getInfographicHistory();
    
    if (history.length === 0) {
        elements.historyContent.innerHTML = '<p class="history-empty">No infographic history yet</p>';
        return;
    }
    
    elements.historyContent.innerHTML = history.map((item, index) => {
        const date = new Date(item.timestamp);
        const dateStr = date.toLocaleDateString();
        const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        
        return `
            <div class="history-item" data-index="${index}">
                <img src="${item.image}" alt="Infographic" class="history-thumbnail">
                <div class="history-item-info">
                    <div class="history-item-title">${escapeHtml(item.title)}</div>
                    <div class="history-item-meta">
                        <span>${dateStr} ${timeStr}</span>
                    </div>
                </div>
            </div>
        `;
    }).join('');
    
    document.querySelectorAll('.history-item').forEach(item => {
        item.addEventListener('click', (e) => {
            const index = parseInt(e.currentTarget.dataset.index);
            viewHistoryInfographic(index);
        });
    });
}

function viewHistoryInfographic(index) {
    const history = getInfographicHistory();
    const item = history[index];
    
    if (!item) return;
    
    elements.modalBody.innerHTML = `
        <h2 class="modal-article-title">${escapeHtml(item.title)}</h2>
        <div class="modal-section">
            <div class="modal-meta-grid">
                ${item.authors ? `
                    <div class="modal-meta-item">
                        <div class="modal-meta-label">Authors</div>
                        <div class="modal-meta-value">${escapeHtml(item.authors)}</div>
                    </div>
                ` : ''}
                ${item.journal ? `
                    <div class="modal-meta-item">
                        <div class="modal-meta-label">Journal</div>
                        <div class="modal-meta-value">${escapeHtml(item.journal)}</div>
                    </div>
                ` : ''}
                ${item.year ? `
                    <div class="modal-meta-item">
                        <div class="modal-meta-label">Year</div>
                        <div class="modal-meta-value">${escapeHtml(item.year)}</div>
                    </div>
                ` : ''}
            </div>
        </div>
        <div class="modal-section">
            <h3 class="modal-section-title">Generated Infographic</h3>
            <img src="${item.image}" alt="Generated Infographic" style="max-width: 100%; height: auto; border-radius: 8px;">
        </div>
        ${item.abstract ? `
            <div class="modal-section">
                <h3 class="modal-section-title">Abstract</h3>
                <div class="modal-abstract">${escapeHtml(item.abstract)}</div>
            </div>
        ` : ''}
    `;
    
    toggleHistory();
    elements.modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function clearAllHistory() {
    if (confirm('Are you sure you want to clear all infographic history?')) {
        localStorage.removeItem('infographic_history');
        renderHistory();
    }
}

init();
