// Application State
let state = {
    releases: [],
    selectedIds: new Set(),
    currentFilter: 'all',
    searchQuery: '',
    cachedTimestamp: null,
    modalData: {
        text: '',
        url: ''
    }
};

// DOM Elements
const elements = {
    refreshBtn: document.getElementById('refresh-btn'),
    refreshIcon: document.getElementById('refresh-icon'),
    spinner: document.getElementById('spinner'),
    lastUpdatedText: document.getElementById('last-updated-text'),
    
    // Theme and Export selectors
    themeToggle: document.getElementById('theme-toggle'),
    themeIconSun: document.getElementById('theme-icon-sun'),
    themeIconMoon: document.getElementById('theme-icon-moon'),
    exportCsvBtn: document.getElementById('export-csv-btn'),
    
    // Stats
    statTotal: document.getElementById('stat-total'),
    statFeatures: document.getElementById('stat-features'),
    statAnnouncements: document.getElementById('stat-announcements'),
    statIssues: document.getElementById('stat-issues'),
    statDeprecated: document.getElementById('stat-deprecated'),
    statCards: document.querySelectorAll('.stat-card'),
    
    // Controls
    searchInput: document.getElementById('search-input'),
    searchClearBtn: document.getElementById('search-clear-btn'),
    typeFilters: document.getElementById('type-filters'),
    
    // Feed sections
    skeletonLoader: document.getElementById('skeleton-loader'),
    errorState: document.getElementById('error-state'),
    errorMessage: document.getElementById('error-message'),
    retryBtn: document.getElementById('retry-btn'),
    emptyState: document.getElementById('empty-state'),
    clearFiltersBtn: document.getElementById('clear-filters-btn'),
    releasesGrid: document.getElementById('releases-grid'),
    
    // Selection Bar
    selectionBar: document.getElementById('selection-bar'),
    selectedNumber: document.getElementById('selected-number'),
    clearSelectionBtn: document.getElementById('clear-selection-btn'),
    tweetSelectedBtn: document.getElementById('tweet-selected-btn'),
    
    // Modal
    tweetModal: document.getElementById('tweet-modal'),
    modalTitle: document.getElementById('modal-title'),
    tweetTextarea: document.getElementById('tweet-textarea'),
    tweetCharCount: document.getElementById('tweet-char-count'),
    tweetUrlLink: document.getElementById('tweet-url-link'),
    cancelTweetBtn: document.getElementById('cancel-tweet-btn'),
    publishTweetBtn: document.getElementById('publish-tweet-btn'),
    closeModalBtn: document.getElementById('close-modal-btn')
};

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    initTheme(); // Setup local theme settings
    setupEventListeners();
    fetchReleases(false); // Fetch on load (loads cached data if available)
});

// Event Listeners Setup
function setupEventListeners() {
    // Theme toggle
    elements.themeToggle.addEventListener('click', toggleTheme);
    
    // Export CSV
    elements.exportCsvBtn.addEventListener('click', exportToCSV);

    // Refresh feed
    elements.refreshBtn.addEventListener('click', () => fetchReleases(true));
    elements.retryBtn.addEventListener('click', () => fetchReleases(true));
    
    // Search
    elements.searchInput.addEventListener('input', handleSearchInput);
    elements.searchClearBtn.addEventListener('click', clearSearch);
    
    // Type Filter Pills
    elements.typeFilters.addEventListener('click', handleFilterPillClick);
    
    // Stats Cards (acting as filters)
    elements.statCards.forEach(card => {
        card.addEventListener('click', () => {
            const filterType = card.dataset.filter;
            // Map 'all' filter to filter pills
            const targetType = filterType === 'all' ? 'all' : filterType;
            
            // Highlight matching filter pill
            const pills = elements.typeFilters.querySelectorAll('.pill');
            pills.forEach(pill => {
                if (pill.dataset.type === targetType) {
                    pill.classList.add('active');
                } else {
                    pill.classList.remove('active');
                }
            });
            
            state.currentFilter = targetType;
            renderReleases();
            
            // Scroll to controls
            elements.searchInput.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    });
    
    // Empty state clear filters
    elements.clearFiltersBtn.addEventListener('click', resetAllFilters);
    
    // Selection Bar
    elements.clearSelectionBtn.addEventListener('click', clearSelection);
    elements.tweetSelectedBtn.addEventListener('click', handleTweetSelected);
    
    // Modal
    elements.tweetTextarea.addEventListener('input', updateCharCount);
    elements.closeModalBtn.addEventListener('click', closeTweetModal);
    elements.cancelTweetBtn.addEventListener('click', closeTweetModal);
    elements.publishTweetBtn.addEventListener('click', publishTweet);
    
    // Close modal on escape key or clicking outside the card
    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !elements.tweetModal.classList.contains('hidden')) {
            closeTweetModal();
        }
    });
    elements.tweetModal.addEventListener('click', (e) => {
        if (e.target === elements.tweetModal) {
            closeTweetModal();
        }
    });
}

// Fetch Release Notes from API
async function fetchReleases(forceRefresh = false) {
    // Loading State
    setLoadingState(true);
    
    try {
        const url = `/api/releases${forceRefresh ? '?refresh=true' : ''}`;
        const response = await fetch(url);
        const data = await response.json();
        
        if (!response.ok || !data.success) {
            throw new Error(data.error || 'Server error fetching release notes');
        }
        
        state.releases = data.releases;
        state.cachedTimestamp = data.timestamp;
        
        // Reset selections on fresh fetch
        state.selectedIds.clear();
        updateSelectionBar();
        
        // Update dashboard details
        updateStats();
        updateLastUpdatedTime();
        
        // Render
        renderReleases();
        
        // Hide error state
        elements.errorState.classList.add('hidden');
    } catch (error) {
        console.error('Fetch Error:', error);
        elements.errorMessage.textContent = error.message || 'Could not fetch release notes. Check Flask connection.';
        elements.errorState.classList.remove('hidden');
        elements.releasesGrid.classList.add('hidden');
        elements.emptyState.classList.add('hidden');
    } finally {
        setLoadingState(false);
    }
}

// Set Loading UI State
function setLoadingState(isLoading) {
    if (isLoading) {
        elements.refreshBtn.disabled = true;
        elements.refreshIcon.classList.add('hidden');
        elements.spinner.classList.remove('hidden');
        
        elements.skeletonLoader.classList.remove('hidden');
        elements.releasesGrid.classList.add('hidden');
        elements.errorState.classList.add('hidden');
        elements.emptyState.classList.add('hidden');
    } else {
        elements.refreshBtn.disabled = false;
        elements.refreshIcon.classList.remove('hidden');
        elements.spinner.classList.add('hidden');
        
        elements.skeletonLoader.classList.add('hidden');
    }
}

// Update Last Updated Text
function updateLastUpdatedTime() {
    if (!state.cachedTimestamp) {
        elements.lastUpdatedText.textContent = 'Last updated: unknown';
        return;
    }
    
    const date = new Date(state.cachedTimestamp * 1000);
    const timeString = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    elements.lastUpdatedText.textContent = `Last updated: ${timeString}`;
}

// Calculate and Update Dashboard Stats
function updateStats() {
    const counts = {
        total: state.releases.length,
        Feature: 0,
        Announcement: 0,
        Issue: 0,
        Deprecated: 0
    };
    
    state.releases.forEach(release => {
        if (counts[release.type] !== undefined) {
            counts[release.type]++;
        }
    });
    
    elements.statTotal.textContent = counts.total;
    elements.statFeatures.textContent = counts.Feature;
    elements.statAnnouncements.textContent = counts.Announcement;
    elements.statIssues.textContent = counts.Issue;
    elements.statDeprecated.textContent = counts.Deprecated;
}

// Search Inputs Handler
function handleSearchInput(e) {
    state.searchQuery = e.target.value.trim().toLowerCase();
    
    if (state.searchQuery.length > 0) {
        elements.searchClearBtn.classList.remove('hidden');
    } else {
        elements.searchClearBtn.classList.add('hidden');
    }
    
    renderReleases();
}

function clearSearch() {
    elements.searchInput.value = '';
    state.searchQuery = '';
    elements.searchClearBtn.classList.add('hidden');
    renderReleases();
    elements.searchInput.focus();
}

// Pill Filter Handler
function handleFilterPillClick(e) {
    const pill = e.target.closest('.pill');
    if (!pill) return;
    
    // Toggle active class
    const pills = elements.typeFilters.querySelectorAll('.pill');
    pills.forEach(p => p.classList.remove('active'));
    pill.classList.add('active');
    
    state.currentFilter = pill.dataset.type;
    renderReleases();
}

function resetAllFilters() {
    // Clear search
    elements.searchInput.value = '';
    state.searchQuery = '';
    elements.searchClearBtn.classList.add('hidden');
    
    // Reset pill filters
    const pills = elements.typeFilters.querySelectorAll('.pill');
    pills.forEach(p => {
        if (p.dataset.type === 'all') {
            p.classList.add('active');
        } else {
            p.classList.remove('active');
        }
    });
    state.currentFilter = 'all';
    
    renderReleases();
}

// Filter and Render Cards to Grid
function renderReleases() {
    // Filter logic
    const filtered = state.releases.filter(release => {
        const matchesType = state.currentFilter === 'all' || release.type === state.currentFilter;
        
        const textToSearch = `${release.date} ${release.type} ${release.description_text}`.toLowerCase();
        const matchesSearch = !state.searchQuery || textToSearch.includes(state.searchQuery);
        
        return matchesType && matchesSearch;
    });
    
    // UI Layout Toggles
    if (filtered.length === 0) {
        elements.releasesGrid.classList.add('hidden');
        elements.emptyState.classList.remove('hidden');
        return;
    }
    
    elements.emptyState.classList.add('hidden');
    elements.releasesGrid.classList.remove('hidden');
    
    // Clear grid
    elements.releasesGrid.innerHTML = '';
    
    // Append Cards
    filtered.forEach(release => {
        const card = createReleaseCard(release);
        elements.releasesGrid.appendChild(card);
    });
}

// Create Card DOM Element
function createReleaseCard(release) {
    const card = document.createElement('article');
    card.className = `release-card ${state.selectedIds.has(release.id) ? 'selected' : ''}`;
    card.dataset.id = release.id;
    
    // Map release categories to CSS badges
    const badgeClass = `badge-${release.type.toLowerCase()}`;
    
    card.innerHTML = `
        <div class="card-header-row">
            <div class="card-meta">
                <span class="badge ${badgeClass}">${release.type}</span>
                <time class="card-date">${release.date}</time>
            </div>
            <div class="card-checkbox-wrapper">
                <div class="card-checkbox" role="checkbox" aria-checked="${state.selectedIds.has(release.id)}" aria-label="Select update"></div>
            </div>
        </div>
        <div class="card-body">
            ${release.description_html}
        </div>
        <div class="card-actions">
            <button class="card-btn card-btn-copy" data-action="copy">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                </svg>
                <span class="copy-text">Copy</span>
            </button>
            <button class="card-btn card-btn-tweet" data-action="tweet">
                <svg viewBox="0 0 24 24" fill="currentColor" class="icon">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                </svg>
                <span>Tweet</span>
            </button>
            <a href="${release.link}" target="_blank" rel="noopener noreferrer" class="card-btn" data-action="link">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon">
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3"/>
                </svg>
                <span>View Docs</span>
            </a>
        </div>
    `;
    
    // Card Selection Toggle
    card.addEventListener('click', (e) => {
        // Prevent trigger if user clicked a link or button
        if (e.target.closest('a') || e.target.closest('button') || e.target.closest('[data-action]')) {
            // If the tweet button was clicked
            const tweetBtn = e.target.closest('[data-action="tweet"]');
            if (tweetBtn) {
                handleSingleTweet(release);
            }
            
            // If the copy button was clicked
            const copyBtn = e.target.closest('[data-action="copy"]');
            if (copyBtn) {
                handleCopyText(release, copyBtn);
            }
            return;
        }
        
        toggleCardSelection(release.id, card);
    });
    
    return card;
}

// Toggle Selection
function toggleCardSelection(id, cardElement) {
    if (state.selectedIds.has(id)) {
        state.selectedIds.delete(id);
        cardElement.classList.remove('selected');
        cardElement.querySelector('.card-checkbox').setAttribute('aria-checked', 'false');
    } else {
        state.selectedIds.add(id);
        cardElement.classList.add('selected');
        cardElement.querySelector('.card-checkbox').setAttribute('aria-checked', 'true');
    }
    
    updateSelectionBar();
}

function clearSelection() {
    state.selectedIds.clear();
    
    // Remove selected class from all cards
    const cards = elements.releasesGrid.querySelectorAll('.release-card');
    cards.forEach(card => {
        card.classList.remove('selected');
        const checkbox = card.querySelector('.card-checkbox');
        if (checkbox) checkbox.setAttribute('aria-checked', 'false');
    });
    
    updateSelectionBar();
}

// Update Selection Drawer UI
function updateSelectionBar() {
    const count = state.selectedIds.size;
    elements.selectedNumber.textContent = count;
    
    if (count > 0) {
        elements.selectionBar.classList.add('active');
    } else {
        elements.selectionBar.classList.remove('active');
    }
}

// Formatting Tweet text safely matching 280-char limits
// Twitter URL counts as 23 characters, so max text composition limit is 256.
const MAX_TWEET_TEXT_LEN = 256; 

function handleSingleTweet(release) {
    // Generate Draft
    const header = `BigQuery ${release.type} (${release.date}): `;
    const content = release.description_text;
    const footer = ` #GoogleCloud #BigQuery`;
    
    // Calculate space left for the release content
    const baseLength = header.length + footer.length;
    const budgetForContent = MAX_TWEET_TEXT_LEN - baseLength;
    
    let trimmedContent = content;
    if (content.length > budgetForContent) {
        trimmedContent = content.substring(0, budgetForContent - 3) + '...';
    }
    
    const draftText = `${header}"${trimmedContent}"${footer}`;
    const url = release.link || 'https://cloud.google.com/bigquery';
    
    openTweetModal('Draft Tweet', draftText, url);
}

function handleTweetSelected() {
    if (state.selectedIds.size === 0) return;
    
    // Gather selected releases in order
    const selectedReleases = state.releases.filter(r => state.selectedIds.has(r.id));
    
    let draftText = '';
    let url = 'https://cloud.google.com/bigquery/docs/release-notes';
    
    if (selectedReleases.length === 1) {
        // Just use single release format
        handleSingleTweet(selectedReleases[0]);
        return;
    }
    
    // Multi-selection summary formatting
    const header = `BigQuery updates digest:`;
    const footer = `\n#GoogleCloud #BigQuery`;
    
    // Compile update points
    let bulletPoints = [];
    selectedReleases.forEach(r => {
        bulletPoints.push(`- [${r.type}] ${r.description_text}`);
    });
    
    // Try joining points
    let pointsText = bulletPoints.join('\n');
    const baseLength = header.length + footer.length + 1; // plus newline
    const budgetForPoints = MAX_TWEET_TEXT_LEN - baseLength;
    
    if (pointsText.length > budgetForPoints) {
        // If it overflows, let's shrink individual points
        const count = selectedReleases.length;
        const budgetPerPoint = Math.floor(budgetForPoints / count) - 5; // buffer for bullet markers and line breaks
        
        bulletPoints = selectedReleases.map(r => {
            let desc = r.description_text;
            if (desc.length > budgetPerPoint) {
                desc = desc.substring(0, budgetPerPoint - 3) + '...';
            }
            return `- [${r.type}] ${desc}`;
        });
        pointsText = bulletPoints.join('\n');
    }
    
    draftText = `${header}\n${pointsText}${footer}`;
    
    // If all selected releases share the same link (same date), use it. Otherwise use generic release notes link
    const firstLink = selectedReleases[0].link;
    const allSameLink = selectedReleases.every(r => r.link === firstLink);
    if (allSameLink && firstLink) {
        url = firstLink;
    }
    
    openTweetModal(`Share Digest (${selectedReleases.length} updates)`, draftText, url);
}

// Modal Workflows
function openTweetModal(title, text, url) {
    elements.modalTitle.textContent = title;
    elements.tweetTextarea.value = text;
    elements.tweetTextarea.maxLength = MAX_TWEET_TEXT_LEN;
    
    state.modalData.text = text;
    state.modalData.url = url;
    
    elements.tweetUrlLink.href = url;
    elements.tweetUrlLink.textContent = url;
    
    updateCharCount();
    
    elements.tweetModal.classList.remove('hidden');
    elements.tweetTextarea.focus();
    // Prevent background scrolling
    document.body.style.overflow = 'hidden';
}

function closeTweetModal() {
    elements.tweetModal.classList.add('hidden');
    // Re-enable background scrolling
    document.body.style.overflow = '';
}

function updateCharCount() {
    const textLen = elements.tweetTextarea.value.length;
    elements.tweetCharCount.textContent = textLen;
    
    // Add visual indicator styling
    if (textLen >= MAX_TWEET_TEXT_LEN - 15) {
        elements.tweetCharCount.className = 'tweet-char-counter error';
    } else if (textLen >= MAX_TWEET_TEXT_LEN - 40) {
        elements.tweetCharCount.className = 'tweet-char-counter warning';
    } else {
        elements.tweetCharCount.className = 'tweet-char-counter';
    }
    
    // Disable tweet button if empty or overflows
    elements.publishTweetBtn.disabled = textLen === 0 || textLen > MAX_TWEET_TEXT_LEN;
}

function publishTweet() {
    const text = elements.tweetTextarea.value;
    const url = state.modalData.url;
    
    const intentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
    
    // Open Twitter Web Intent
    window.open(intentUrl, '_blank', 'noopener,noreferrer,width=600,height=400');
    
    closeTweetModal();
}

// Copy single release note to clipboard
function handleCopyText(release, button) {
    const header = `BigQuery ${release.type} (${release.date}):\n`;
    const fullText = `${header}${release.description_text}\n\nLink: ${release.link}`;
    
    navigator.clipboard.writeText(fullText).then(() => {
        // Change button layout to indicate success
        button.classList.add('copied');
        const originalHtml = button.innerHTML;
        
        button.innerHTML = `
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon">
                <polyline points="20 6 9 17 4 12"/>
            </svg>
            <span>Copied!</span>
        `;
        
        setTimeout(() => {
            button.classList.remove('copied');
            button.innerHTML = originalHtml;
        }, 1500);
    }).catch(err => {
        console.error('Failed to copy to clipboard: ', err);
        alert('Could not copy to clipboard. Please try again.');
    });
}

// Local Theme Management (Light / Dark)
function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    if (savedTheme === 'light') {
        document.body.classList.add('light-theme');
        elements.themeIconSun.classList.add('hidden');
        elements.themeIconMoon.classList.remove('hidden');
    } else {
        document.body.classList.remove('light-theme');
        elements.themeIconSun.classList.remove('hidden');
        elements.themeIconMoon.classList.add('hidden');
    }
}

function toggleTheme() {
    const isLight = document.body.classList.toggle('light-theme');
    localStorage.setItem('theme', isLight ? 'light' : 'dark');
    
    if (isLight) {
        elements.themeIconSun.classList.add('hidden');
        elements.themeIconMoon.classList.remove('hidden');
    } else {
        elements.themeIconSun.classList.remove('hidden');
        elements.themeIconMoon.classList.add('hidden');
    }
}

// Export release notes to CSV
function exportToCSV() {
    let listToExport = [];
    
    // If there is selection, export selected. Otherwise, export filtered displayed list
    if (state.selectedIds.size > 0) {
        listToExport = state.releases.filter(r => state.selectedIds.has(r.id));
    } else {
        listToExport = state.releases.filter(release => {
            const matchesType = state.currentFilter === 'all' || release.type === state.currentFilter;
            const textToSearch = `${release.date} ${release.type} ${release.description_text}`.toLowerCase();
            const matchesSearch = !state.searchQuery || textToSearch.includes(state.searchQuery);
            return matchesType && matchesSearch;
        });
    }
    
    if (listToExport.length === 0) {
        alert("No release notes found matching current search/filters to export.");
        return;
    }
    
    // CSV headers and rows
    const headers = ["ID", "Date", "Type", "Link", "Description"];
    const rows = listToExport.map(r => [
        r.id,
        r.date,
        r.type,
        r.link,
        r.description_text
    ]);
    
    // Safely escape double quotes
    const csvContent = [
        headers.map(h => `"${h.replace(/"/g, '""')}"`).join(","),
        ...rows.map(row => row.map(cell => `"${(cell || '').replace(/"/g, '""')}"`).join(","))
    ].join("\n");
    
    // Add UTF-8 BOM (\ufeff) to fix Microsoft Excel encoding rendering for Chinese/special chars
    const blob = new Blob(["\ufeff" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement("a");
    const today = new Date().toISOString().slice(0, 10);
    
    link.setAttribute("href", url);
    link.setAttribute("download", `bigquery_releases_${today}.csv`);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}
