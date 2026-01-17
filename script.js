// API Base URL
const API_BASE_URL = 'http://localhost:8080';

// DOM Elements
const tabButtons = document.querySelectorAll('.tab-btn');
const searchForms = document.querySelectorAll('.search-form');
const searchByNameForm = document.getElementById('search-by-name');
const searchByCodeForm = document.getElementById('search-by-code');
const resultsSection = document.getElementById('results');
const resultsList = document.getElementById('results-list');
const resultsCount = document.getElementById('results-count');
const loadingSpinner = document.getElementById('loading');
const noResults = document.getElementById('no-results');
const trainsGrid = document.getElementById('trains-grid');
const stationsList = document.getElementById('stations-list');

// State
let allTrains = [];
let allStations = new Set();

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
    loadAllTrains();
});

// Initialize application
function initializeApp() {
    // Smooth scrolling for navigation links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });

    // Update active nav link on scroll
    window.addEventListener('scroll', updateActiveNavLink);
}

// Setup event listeners
function setupEventListeners() {
    // Tab switching
    tabButtons.forEach(button => {
        button.addEventListener('click', () => switchTab(button.dataset.tab));
    });

    // Form submissions
    searchByNameForm.addEventListener('submit', handleSearchByName);
    searchByCodeForm.addEventListener('submit', handleSearchByCode);

    // Input validation and formatting
    const codeInputs = document.querySelectorAll('#source-code, #dest-code');
    codeInputs.forEach(input => {
        input.addEventListener('input', function() {
            this.value = this.value.toUpperCase();
        });
    });
}

// Switch between tabs
function switchTab(tabName) {
    // Update tab buttons
    tabButtons.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === tabName);
    });

    // Update forms
    searchForms.forEach(form => {
        form.classList.toggle('active', form.id === `search-${tabName}`);
    });
}

// Swap stations
function swapStations(type) {
    if (type === 'name') {
        const sourceInput = document.getElementById('source-name');
        const destInput = document.getElementById('dest-name');
        const temp = sourceInput.value;
        sourceInput.value = destInput.value;
        destInput.value = temp;
    } else {
        const sourceInput = document.getElementById('source-code');
        const destInput = document.getElementById('dest-code');
        const temp = sourceInput.value;
        sourceInput.value = destInput.value;
        destInput.value = temp;
    }
}

// Handle search by name
async function handleSearchByName(e) {
    e.preventDefault();
    
    const sourceStation = document.getElementById('source-name').value.trim();
    const destinationStation = document.getElementById('dest-name').value.trim();

    if (!sourceStation || !destinationStation) {
        showToast('Please enter both source and destination stations', 'error');
        return;
    }

    if (sourceStation.toLowerCase() === destinationStation.toLowerCase()) {
        showToast('Source and destination stations cannot be the same', 'error');
        return;
    }

    const url = `${API_BASE_URL}/search/by-name?sourceStation=${encodeURIComponent(sourceStation)}&destinationStation=${encodeURIComponent(destinationStation)}`;
    await performSearch(url, sourceStation, destinationStation);
}

// Handle search by code
async function handleSearchByCode(e) {
    e.preventDefault();
    
    const sourceCode = document.getElementById('source-code').value.trim();
    const destinationCode = document.getElementById('dest-code').value.trim();

    if (!sourceCode || !destinationCode) {
        showToast('Please enter both source and destination codes', 'error');
        return;
    }

    if (sourceCode.toUpperCase() === destinationCode.toUpperCase()) {
        showToast('Source and destination codes cannot be the same', 'error');
        return;
    }

    const url = `${API_BASE_URL}/search/by-code?sourceCode=${sourceCode.toUpperCase()}&destinationCode=${destinationCode.toUpperCase()}`;
    await performSearch(url, sourceCode, destinationCode);
}

// Perform search and display results
async function performSearch(url, source, destination) {
    try {
        showLoading();
        scrollToResults();

        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const trains = await response.json();
        displaySearchResults(trains, source, destination);
    } catch (error) {
        console.error('Search error:', error);
        showToast('Failed to search trains. Please check your connection and try again.', 'error');
        hideLoading();
        showNoResults();
    }
}

// Display search results
function displaySearchResults(trains, source, destination) {
    hideLoading();
    
    if (!trains || trains.length === 0) {
        showNoResults();
        resultsCount.textContent = '0 trains found';
        return;
    }

    resultsCount.textContent = `${trains.length} train${trains.length > 1 ? 's' : ''} found`;
    
    resultsList.innerHTML = trains.map(train => `
        <div class="train-card" data-train-id="${train.id}">
            <div class="train-header">
                <div class="train-info">
                    <h3>${train.train.trainName}</h3>
                    <div class="train-number">${train.train.trainNumber}</div>
                </div>
                <div class="train-status">
                    <span class="status-badge available">Available</span>
                </div>
            </div>
            <div class="train-route">
                <div class="station source">
                    <div class="station-name">${train.source.stationName}</div>
                    <div class="station-code">${train.source.stationCode}</div>
                    <div class="station-time">${formatTime(train.departure)}</div>
                    <div class="time-label">Departure</div>
                </div>
                <div class="route-indicator">
                    <div class="route-line"></div>
                    <div class="journey-duration">
                        ${calculateJourneyDuration(train.departure, train.arrival)}
                    </div>
                </div>
                <div class="station destination">
                    <div class="station-name">${train.destination.stationName}</div>
                    <div class="station-code">${train.destination.stationCode}</div>
                    <div class="station-time">${formatTime(train.arrival)}</div>
                    <div class="time-label">Arrival</div>
                </div>
            </div>
            <div class="train-actions">
                <button class="book-btn" onclick="bookTrain(${train.id})">
                    <i class="fas fa-ticket-alt"></i>
                    Book Now
                </button>
                <button class="details-btn" onclick="showTrainDetails(${train.id})">
                    <i class="fas fa-info-circle"></i>
                    Details
                </button>
            </div>
        </div>
    `).join('');

    // Add animation to cards
    setTimeout(() => {
        document.querySelectorAll('.train-card').forEach((card, index) => {
            card.style.opacity = '0';
            card.style.transform = 'translateY(20px)';
            card.style.animation = `fadeInUp 0.6s ease-out ${index * 0.1}s forwards`;
        });
    }, 100);
}

// Load all trains
async function loadAllTrains() {
    try {
        const response = await fetch(`${API_BASE_URL}/train`);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        allTrains = await response.json();
        extractStations();
        populateStationsList();
        displayAllTrains();
    } catch (error) {
        console.error('Error loading trains:', error);
        trainsGrid.innerHTML = `
            <div class="error-message">
                <i class="fas fa-exclamation-triangle"></i>
                <h3>Unable to load trains</h3>
                <p>Please check your connection and refresh the page</p>
                <button onclick="location.reload()" class="retry-btn">Retry</button>
            </div>
        `;
    }
}

// Extract stations from train data
function extractStations() {
    allStations.clear();
    allTrains.forEach(train => {
        if (train.trainschedule) {
            train.trainschedule.forEach(schedule => {
                allStations.add(schedule.source.stationName);
                allStations.add(schedule.destination.stationName);
            });
        }
    });
}

// Populate stations datalist
function populateStationsList() {
    stationsList.innerHTML = Array.from(allStations)
        .sort()
        .map(station => `<option value="${station}">`)
        .join('');
}

// Display all trains
function displayAllTrains() {
    trainsGrid.innerHTML = allTrains.map(train => `
        <div class="train-overview-card" data-train-id="${train.id}">
            <div class="train-overview-header">
                <h3>${train.trainName}</h3>
                <div class="train-number">${train.trainNumber}</div>
            </div>
            <div class="train-overview-actions">
                <button class="details-btn" onclick="showTrainDetails(${train.id})">
                    <i class="fas fa-info-circle"></i>
                    Details
                </button>
            </div>
        </div>
    `).join('');
}
                                     

// Utility functions
function formatTime(timeString) {
    // Convert 24-hour format to 12-hour format with AM/PM
    const [hours, minutes] = timeString.split(':');
    const hour12 = hours % 12 || 12;
    const ampm = hours >= 12 ? 'PM' : 'AM';
    return `${hour12}:${minutes} ${ampm}`;
}

function calculateJourneyDuration(departureTime, arrivalTime) {
    const [depHours, depMinutes] = departureTime.split(':').map(Number);
    const [arrHours, arrMinutes] = arrivalTime.split(':').map(Number);
    
    let depTotalMinutes = depHours * 60 + depMinutes;
    let arrTotalMinutes = arrHours * 60 + arrMinutes;
    
    // Assume next day arrival if arrival time is less than departure time
    if (arrTotalMinutes < depTotalMinutes) {
        arrTotalMinutes += 24 * 60;
    }
    
    const durationMinutes = arrTotalMinutes - depTotalMinutes;
    const hours = Math.floor(durationMinutes / 60);
    const minutes = durationMinutes % 60;
    
    return `${hours}h ${minutes}m`;
}

function showLoading() {
    loadingSpinner.classList.add('show');
    resultsList.innerHTML = '';
    noResults.classList.remove('show');
}

function hideLoading() {
    loadingSpinner.classList.remove('show');
}

function showNoResults() {
    noResults.classList.add('show');
    resultsList.innerHTML = '';
}

function scrollToResults() {
    resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function showToast(message, type = 'info') {
    // Create toast notification
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <div class="toast-content">
            <i class="fas fa-${type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
            <span>${message}</span>
        </div>
    `;
    
    document.body.appendChild(toast);
    
    // Add styles if not already added
    if (!document.getElementById('toast-styles')) {
        const style = document.createElement('style');
        style.id = 'toast-styles';
        style.textContent = `
            .toast {
                position: fixed;
                top: 100px;
                right: 20px;
                background: white;
                border-radius: 10px;
                padding: 15px 20px;
                box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
                z-index: 10000;
                transform: translateX(400px);
                transition: transform 0.3s ease;
                border-left: 4px solid #2563eb;
                max-width: 350px;
            }
            .toast.toast-error {
                border-left-color: #dc2626;
            }
            .toast-content {
                display: flex;
                align-items: center;
                gap: 10px;
                color: #1e293b;
            }
            .toast.show {
                transform: translateX(0);
            }
        `;
        document.head.appendChild(style);
    }
    
    setTimeout(() => toast.classList.add('show'), 100);
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

function updateActiveNavLink() {
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav-link');
    
    let current = '';
    sections.forEach(section => {
        const sectionTop = section.offsetTop - 100;
        if (window.scrollY >= sectionTop) {
            current = section.getAttribute('id');
        }
    });
    
    navLinks.forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('href') === `#${current}`) {
            link.classList.add('active');
        }
    });
}

// Search specific route
function searchSpecificRoute(source, destination) {
    document.getElementById('source-name').value = source;
    document.getElementById('dest-name').value = destination;
    
    // Switch to search by name tab
    switchTab('by-name');
    
    // Scroll to search form
    document.getElementById('home').scrollIntoView({ behavior: 'smooth' });
    
    // Trigger search
    setTimeout(() => {
        handleSearchByName({ preventDefault: () => {} });
    }, 1000);
}

// Book train functionality
function bookTrain(trainId) {
    showToast('Booking feature will be implemented soon!', 'info');
    console.log('Booking train with ID:', trainId);
}

// Show train details
function showTrainDetails(trainId) {
    const train = allTrains.find(t => 
        t.trainschedule.some(schedule => schedule.id === trainId)
    );
    
    if (train) {
        const schedule = train.trainschedule.find(s => s.id === trainId);
        const modal = createDetailsModal(train, schedule);
        document.body.appendChild(modal);
        setTimeout(() => modal.classList.add('show'), 100);
    }
}

// Create details modal
function createDetailsModal(train, schedule) {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <div class="modal-header">
                <h3>${train.trainName}</h3>
                <button class="close-btn" onclick="closeModal(this)">&times;</button>
            </div>
            <div class="modal-body">
                <div class="detail-row">
                    <label>Train Number:</label>
                    <span>${train.trainNumber}</span>
                </div>
                <div class="detail-row">
                    <label>Route:</label>
                    <span>${schedule.source.stationName} → ${schedule.destination.stationName}</span>
                </div>
                <div class="detail-row">
                    <label>Station Codes:</label>
                    <span>${schedule.source.stationCode} → ${schedule.destination.stationCode}</span>
                </div>
                <div class="detail-row">
                    <label>Departure:</label>
                    <span>${formatTime(schedule.departure)}</span>
                </div>
                <div class="detail-row">
                    <label>Arrival:</label>
                    <span>${formatTime(schedule.arrival)}</span>
                </div>
                <div class="detail-row">
                    <label>Journey Duration:</label>
                    <span>${calculateJourneyDuration(schedule.departure, schedule.arrival)}</span>
                </div>
            </div>
            <div class="modal-footer">
                <button class="book-btn" onclick="bookTrain(${schedule.id})">
                    <i class="fas fa-ticket-alt"></i>
                    Book This Train
                </button>
            </div>
        </div>
    `;
    
    // Add modal styles if not already added
    if (!document.getElementById('modal-styles')) {
        const style = document.createElement('style');
        style.id = 'modal-styles';
        style.textContent = `
            .modal {
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.5);
                display: flex;
                align-items: center;
                justify-content: center;
                z-index: 10000;
                opacity: 0;
                transition: opacity 0.3s ease;
            }
            .modal.show {
                opacity: 1;
            }
            .modal-content {
                background: white;
                border-radius: 15px;
                max-width: 500px;
                width: 90%;
                max-height: 80vh;
                overflow-y: auto;
                transform: scale(0.9);
                transition: transform 0.3s ease;
            }
            .modal.show .modal-content {
                transform: scale(1);
            }
            .modal-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: 20px;
                border-bottom: 1px solid #e5e7eb;
            }
            .close-btn {
                background: none;
                border: none;
                font-size: 24px;
                cursor: pointer;
                color: #64748b;
                padding: 5px;
                border-radius: 50%;
                width: 40px;
                height: 40px;
                display: flex;
                align-items: center;
                justify-content: center;
            }
            .close-btn:hover {
                background: #f1f5f9;
                color: #dc2626;
            }
            .modal-body {
                padding: 20px;
            }
            .detail-row {
                display: flex;
                justify-content: space-between;
                margin-bottom: 15px;
                padding-bottom: 10px;
                border-bottom: 1px solid #f1f5f9;
            }
            .detail-row:last-child {
                border-bottom: none;
                margin-bottom: 0;
            }
            .detail-row label {
                font-weight: 600;
                color: #374151;
            }
            .detail-row span {
                color: #1e293b;
            }
            .modal-footer {
                padding: 20px;
                border-top: 1px solid #e5e7eb;
                text-align: center;
            }
            .book-btn, .details-btn, .search-route-btn {
                background: linear-gradient(135deg, #2563eb, #1d4ed8);
                color: white;
                border: none;
                padding: 10px 20px;
                border-radius: 8px;
                cursor: pointer;
                font-weight: 500;
                transition: all 0.3s ease;
                display: inline-flex;
                align-items: center;
                gap: 8px;
                text-decoration: none;
            }
            .book-btn:hover, .details-btn:hover, .search-route-btn:hover {
                transform: translateY(-2px);
                box-shadow: 0 5px 15px rgba(37, 99, 235, 0.4);
            }
            .details-btn {
                background: linear-gradient(135deg, #64748b, #475569);
                margin-left: 10px;
            }
            .search-route-btn {
                width: 100%;
                justify-content: center;
                margin-top: 15px;
            }
            .train-actions {
                margin-top: 20px;
                padding-top: 15px;
                border-top: 1px solid #e5e7eb;
                text-align: center;
            }
            .status-badge {
                background: #10b981;
                color: white;
                padding: 4px 12px;
                border-radius: 20px;
                font-size: 0.8rem;
                font-weight: 500;
            }
            .time-label {
                font-size: 0.8rem;
                color: #64748b;
                margin-top: 4px;
            }
            .journey-duration {
                text-align: center;
                font-size: 0.9rem;
                color: #64748b;
                margin-top: 8px;
            }
            .error-message {
                text-align: center;
                padding: 3rem;
                color: #64748b;
                grid-column: 1 / -1;
            }
            .error-message i {
                font-size: 3rem;
                margin-bottom: 1rem;
                color: #dc2626;
            }
            .retry-btn {
                background: #2563eb;
                color: white;
                border: none;
                padding: 10px 20px;
                border-radius: 8px;
                cursor: pointer;
                margin-top: 1rem;
            }
        `;
        document.head.appendChild(style);
    }
    
    return modal;
}

// Close modal
function closeModal(btn) {
    const modal = btn.closest('.modal');
    modal.classList.remove('show');
    setTimeout(() => modal.remove(), 300);
}

// Close modal when clicking outside
document.addEventListener('click', function(e) {
    if (e.target.classList.contains('modal')) {
        closeModal(e.target.querySelector('.close-btn'));
    }
});

// Keyboard navigation
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        const modal = document.querySelector('.modal.show');
        if (modal) {
            closeModal(modal.querySelector('.close-btn'));
        }
    }
});