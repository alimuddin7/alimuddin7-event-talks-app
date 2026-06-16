// Global State
let allUpdates = [];
let filteredUpdates = [];
let selectedUpdate = null;
let activeFilter = 'all';
let searchQuery = '';

// DOM Elements
const refreshBtn = document.getElementById('refresh-btn');
const spinner = document.getElementById('spinner');
const refreshIcon = document.getElementById('refresh-icon');
const searchInput = document.getElementById('search-input');
const clearSearchBtn = document.getElementById('clear-search');
const filterChips = document.getElementById('filter-chips');
const loadingState = document.getElementById('loading-state');
const errorState = document.getElementById('error-state');
const errorMessage = document.getElementById('error-message');
const retryBtn = document.getElementById('retry-btn');
const emptyState = document.getElementById('empty-state');
const releasesContainer = document.getElementById('releases-container');

// Floating Selection Bar Elements
const floatingBar = document.getElementById('floating-bar');
const selectionPreviewText = document.getElementById('selection-preview-text');
const floatingDeselectBtn = document.getElementById('floating-deselect');
const floatingTweetBtn = document.getElementById('floating-tweet-btn');

// Modal Elements
const tweetModal = document.getElementById('tweet-modal');
const tweetTextarea = document.getElementById('tweet-text');
const charCount = document.getElementById('char-count');
const charWarning = document.getElementById('char-warning');
const cancelTweetBtn = document.getElementById('cancel-tweet');
const publishTweetBtn = document.getElementById('publish-tweet');
const closeModalBtn = document.getElementById('close-modal');

// Init
document.addEventListener('DOMContentLoaded', () => {
    fetchReleases();
    setupEventListeners();
});

// Event Listeners Setup
function setupEventListeners() {
    // Refresh feed
    refreshBtn.addEventListener('click', fetchReleases);
    retryBtn.addEventListener('click', fetchReleases);

    // Search input
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase().trim();
        toggleClearButton();
        filterAndRender();
    });

    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        searchQuery = '';
        toggleClearButton();
        searchInput.focus();
        filterAndRender();
    });

    // Filter Chips
    filterChips.addEventListener('click', (e) => {
        const chip = e.target.closest('.chip');
        if (!chip) return;

        // Toggle active class
        document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');

        activeFilter = chip.dataset.type;
        filterAndRender();
    });

    // Floating Bar Deselect
    floatingDeselectBtn.addEventListener('click', deselectCurrentUpdate);

    // Floating Bar Tweet
    floatingTweetBtn.addEventListener('click', () => {
        if (selectedUpdate) {
            openTweetModal(selectedUpdate);
        }
    });

    // Modal Close handlers
    closeModalBtn.addEventListener('click', closeTweetModal);
    cancelTweetBtn.addEventListener('click', closeTweetModal);
    tweetModal.querySelector('.modal-backdrop').addEventListener('click', closeTweetModal);

    // Character counter for textarea
    tweetTextarea.addEventListener('input', updateCharCounter);

    // Publish Tweet on X
    publishTweetBtn.addEventListener('click', publishTweet);

    // ESC key closes modal
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !tweetModal.classList.contains('hidden')) {
            closeTweetModal();
        }
    });
}

// Helper to toggle clear button visibility
function toggleClearButton() {
    if (searchQuery.length > 0) {
        clearSearchBtn.classList.remove('hidden');
    } else {
        clearSearchBtn.classList.add('hidden');
    }
}

// Fetch releases from API
async function fetchReleases() {
    showLoading();
    deselectCurrentUpdate();

    try {
        const response = await fetch('/api/releases');
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        if (data.status === 'error') {
            throw new Error(data.message || 'Unknown backend error');
        }

        processFeedData(data.entries);
        hideLoading();
        filterAndRender();
    } catch (error) {
        console.error('Fetch error:', error);
        showError(error.message);
    }
}

// Process XML feed entries and split them into sub-updates
function processFeedData(entries) {
    allUpdates = [];
    
    entries.forEach((entry, entryIndex) => {
        const dateStr = entry.title || 'Unknown Date';
        const link = entry.link || 'https://cloud.google.com/bigquery/docs/release-notes';
        const htmlContent = entry.content || '';
        
        // Parse the sub-updates in the HTML content
        const parsed = parseContentUpdates(htmlContent, dateStr, link, entryIndex);
        allUpdates = allUpdates.concat(parsed);
    });
}

// Parse DOM to find specific updates grouped by h3 headers
function parseContentUpdates(htmlContent, dateStr, baseLink, entryIndex) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlContent, 'text/html');
    const body = doc.body;
    
    const updates = [];
    let currentType = '';
    let currentHTML = [];
    let subIndex = 0;
    
    for (let i = 0; i < body.children.length; i++) {
        const child = body.children[i];
        
        if (child.tagName === 'H3') {
            // Save the previous accumulated update
            if (currentType && currentHTML.length > 0) {
                const htmlStr = currentHTML.join('');
                updates.push(createUpdateObject(currentType, htmlStr, dateStr, baseLink, entryIndex, subIndex++));
            }
            currentType = child.textContent.trim();
            currentHTML = [];
        } else {
            // Append child outerHTML
            if (currentType) {
                currentHTML.push(child.outerHTML);
            } else {
                // If it starts without H3, classify as Change
                currentType = 'Change';
                currentHTML.push(child.outerHTML);
            }
        }
    }
    
    // Save last update
    if (currentType && currentHTML.length > 0) {
        const htmlStr = currentHTML.join('');
        updates.push(createUpdateObject(currentType, htmlStr, dateStr, baseLink, entryIndex, subIndex++));
    }
    
    return updates;
}

// Factory function for update object
function createUpdateObject(type, htmlContent, dateStr, baseLink, entryIndex, subIndex) {
    const textContent = cleanText(htmlContent);
    return {
        id: `up-${entryIndex}-${subIndex}`,
        type: type.toLowerCase(),
        typeName: type,
        content: htmlContent,
        text: textContent,
        date: dateStr,
        link: baseLink
    };
}

// Clean HTML tags and extract readable text
function cleanText(html) {
    const temp = document.createElement('div');
    temp.innerHTML = html;
    
    // Replace anchor tags with their text + link in parenthesis
    const links = temp.querySelectorAll('a');
    links.forEach(link => {
        const text = link.textContent;
        const href = link.getAttribute('href');
        if (href && !href.startsWith('#')) {
            // Resolve relative URLs if needed, but for X intent standard is fine
            let absoluteHref = href;
            if (href.startsWith('/')) {
                absoluteHref = 'https://cloud.google.com' + href;
            }
            link.textContent = `${text} (${absoluteHref})`;
        }
    });

    return temp.textContent || temp.innerText || "";
}

// Filter all updates based on active chip and search query
function filterAndRender() {
    filteredUpdates = allUpdates.filter(update => {
        // Type filter match
        let matchesType = false;
        if (activeFilter === 'all') {
            matchesType = true;
        } else if (activeFilter === 'change') {
            // Map general categories to 'change'
            matchesType = !['feature', 'deprecation', 'issue'].includes(update.type);
        } else {
            matchesType = update.type === activeFilter;
        }

        // Search query match
        let matchesSearch = true;
        if (searchQuery.length > 0) {
            matchesSearch = update.text.toLowerCase().includes(searchQuery) ||
                            update.typeName.toLowerCase().includes(searchQuery) ||
                            update.date.toLowerCase().includes(searchQuery);
        }

        return matchesType && matchesSearch;
    });

    renderReleases();
}

// Render filtered updates to DOM grouped by date
function renderReleases() {
    releasesContainer.innerHTML = '';
    
    if (filteredUpdates.length === 0) {
        emptyState.classList.remove('hidden');
        return;
    }
    emptyState.classList.add('hidden');

    // Group by Date
    const grouped = {};
    filteredUpdates.forEach(update => {
        if (!grouped[update.date]) {
            grouped[update.date] = [];
        }
        grouped[update.date].push(update);
    });

    // Create HTML for each date group
    Object.keys(grouped).forEach(date => {
        const dateGroup = document.createElement('div');
        dateGroup.className = 'date-group';
        
        const dateHeader = document.createElement('div');
        dateHeader.className = 'date-header';
        dateHeader.innerHTML = `
            <div class="date-dot"></div>
            <h2 class="date-title">${date}</h2>
        `;
        dateGroup.appendChild(dateHeader);

        const cardsList = document.createElement('div');
        cardsList.className = 'cards-list';

        grouped[date].forEach(update => {
            const card = document.createElement('div');
            card.className = `release-card ${selectedUpdate && selectedUpdate.id === update.id ? 'selected' : ''}`;
            card.dataset.id = update.id;
            
            // Map types to corresponding badge styles
            let badgeClass = 'badge-change';
            if (update.type === 'feature') badgeClass = 'badge-feature';
            else if (update.type === 'deprecation') badgeClass = 'badge-deprecation';
            else if (update.type === 'issue') badgeClass = 'badge-issue';
            
            card.innerHTML = `
                <div class="card-header-meta">
                    <span class="badge ${badgeClass}">${update.typeName}</span>
                    <div class="card-checkbox" role="checkbox" aria-checked="${selectedUpdate && selectedUpdate.id === update.id ? 'true' : 'false'}">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="20 6 9 17 4 12"></polyline>
                        </svg>
                    </div>
                </div>
                <div class="card-body">
                    ${update.content}
                </div>
                <div class="card-footer">
                    <button class="btn-card-tweet" title="Draft Tweet for this update">
                        <svg class="x-icon" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                        </svg>
                        <span>Tweet</span>
                    </button>
                </div>
            `;

            // Card click selects/deselects the update
            card.addEventListener('click', (e) => {
                // If they clicked the Tweet button, open composer directly
                if (e.target.closest('.btn-card-tweet')) {
                    e.stopPropagation();
                    openTweetModal(update);
                    return;
                }
                
                // If they clicked a link, let the browser handle it
                if (e.target.tagName === 'A') {
                    e.stopPropagation();
                    return;
                }

                toggleUpdateSelection(update);
            });

            cardsList.appendChild(card);
        });

        dateGroup.appendChild(cardsList);
        releasesContainer.appendChild(dateGroup);
    });
}

// Toggle selection state of an update
function toggleUpdateSelection(update) {
    if (selectedUpdate && selectedUpdate.id === update.id) {
        deselectCurrentUpdate();
    } else {
        selectUpdate(update);
    }
}

// Select an update
function selectUpdate(update) {
    selectedUpdate = update;
    
    // Update active class on cards
    document.querySelectorAll('.release-card').forEach(card => {
        if (card.dataset.id === update.id) {
            card.classList.add('selected');
            card.querySelector('.card-checkbox').setAttribute('aria-checked', 'true');
        } else {
            card.classList.remove('selected');
            card.querySelector('.card-checkbox').setAttribute('aria-checked', 'false');
        }
    });

    // Update floating bar
    selectionPreviewText.textContent = update.text;
    floatingBar.classList.add('visible');
}

// Deselect current update
function deselectCurrentUpdate() {
    selectedUpdate = null;
    document.querySelectorAll('.release-card').forEach(card => {
        card.classList.remove('selected');
        card.querySelector('.card-checkbox').setAttribute('aria-checked', 'false');
    });
    
    floatingBar.classList.remove('visible');
}

// Draft Tweet content formatting
function draftTweetText(update) {
    let emoji = '📢';
    if (update.type === 'feature') emoji = '🚀';
    else if (update.type === 'deprecation') emoji = '⚠️';
    else if (update.type === 'issue') emoji = '🛑';
    else if (update.type === 'change') emoji = '🔄';
    
    const typeStr = update.typeName;
    const header = `${emoji} BigQuery ${typeStr} (${update.date}):\n`;
    const link = `\n\nDocs: ${update.link}`;
    
    // Max characters on standard Twitter is 280
    const maxDescLen = 280 - header.length - link.length - 4; // 4 safety factor for tags & ellipsis
    
    let desc = update.text.trim();
    // Normalize spacing (remove consecutive white spaces and line breaks)
    desc = desc.replace(/\s+/g, ' ');
    
    if (desc.length > maxDescLen) {
        desc = desc.substring(0, maxDescLen - 3) + '...';
    }
    
    return `${header}${desc}${link}`;
}

// Open Tweet Modal Composer
function openTweetModal(update) {
    const initialText = draftTweetText(update);
    tweetTextarea.value = initialText;
    
    // Trigger count
    updateCharCounter();
    
    // Display Modal
    tweetModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden'; // Lock background scroll
    tweetTextarea.focus();
}

// Close Tweet Modal
function closeTweetModal() {
    tweetModal.classList.add('hidden');
    document.body.style.overflow = ''; // Unlock scroll
}

// Update Character Count logic
function updateCharCounter() {
    const text = tweetTextarea.value;
    const len = text.length;
    charCount.textContent = len;
    
    // X handles character counts by weighing links as 23 chars, but a raw character check is standard.
    // Let's implement visual color warning
    charCount.classList.remove('warning', 'danger');
    charWarning.classList.add('hidden');
    
    if (len > 280) {
        charCount.classList.add('danger');
        charWarning.classList.remove('hidden');
    } else if (len > 250) {
        charCount.classList.add('warning');
    }
}

// Publish tweet (Redirects to Web Intent)
function publishTweet() {
    const text = tweetTextarea.value.trim();
    if (text.length === 0) return;

    const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
    window.open(twitterUrl, '_blank', 'noopener,noreferrer');
    
    // Close modal after publishing
    closeTweetModal();
}

// UI State Switchers
function showLoading() {
    loadingState.classList.remove('hidden');
    errorState.classList.add('hidden');
    emptyState.classList.add('hidden');
    releasesContainer.classList.add('hidden');
    
    refreshBtn.disabled = true;
    spinner.classList.remove('hidden');
    refreshIcon.classList.add('hidden');
}

function hideLoading() {
    loadingState.classList.add('hidden');
    releasesContainer.classList.remove('hidden');
    
    refreshBtn.disabled = false;
    spinner.classList.add('hidden');
    refreshIcon.classList.remove('hidden');
}

function showError(msg) {
    hideLoading();
    releasesContainer.classList.add('hidden');
    errorState.classList.remove('hidden');
    errorMessage.textContent = msg || 'An unexpected error occurred while fetching release notes.';
}
