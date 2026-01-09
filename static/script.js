const API_BASE = '/api';

// Handle Enter key press
function handleKeyPress(event) {
    if (event.key === 'Enter') {
        fetchUserData();
    }
}

// Fetch user data from API
async function fetchUserData() {
    const username = document.getElementById('username').value.trim();
    
    if (!username) {
        showError('Please enter a LeetCode username');
        return;
    }

    // Show loading state
    showLoading(true);
    hideError();
    hideProfile();

    try {
        const response = await fetch(`${API_BASE}/leetcode/${username}`);
        const data = await response.json();

        if (data.error) {
            showError(data.error);
        } else {
            displayProfile(data);
        }
    } catch (error) {
        showError('Failed to fetch data. Please try again.');
        console.error('Fetch error:', error);
    } finally {
        showLoading(false);
    }
}

// Display profile data
function displayProfile(data) {
    // Profile Header
    document.getElementById('profileUsername').textContent = data.username;
    document.getElementById('profileRanking').textContent = data.ranking || '-';
    document.getElementById('profileReputation').textContent = data.reputation || '-';
    document.getElementById('profileAcceptance').textContent = data.acceptance_rate ? `${data.acceptance_rate}%` : '-';

    // Main Stats
    const totalSolved = data.total_solved || 0;
    const easySolved = data.easy_solved || 0;
    const mediumSolved = data.medium_solved || 0;
    const hardSolved = data.hard_solved || 0;

    document.getElementById('totalSolved').textContent = totalSolved;
    document.getElementById('easySolved').textContent = easySolved;
    document.getElementById('mediumSolved').textContent = mediumSolved;
    document.getElementById('hardSolved').textContent = hardSolved;

    // Calculate percentages
    const easyPercent = totalSolved > 0 ? Math.round((easySolved / totalSolved) * 100) : 0;
    const mediumPercent = totalSolved > 0 ? Math.round((mediumSolved / totalSolved) * 100) : 0;
    const hardPercent = totalSolved > 0 ? Math.round((hardSolved / totalSolved) * 100) : 0;

    // Update progress bars
    document.getElementById('easyBar').style.width = easyPercent + '%';
    document.getElementById('mediumBar').style.width = mediumPercent + '%';
    document.getElementById('hardBar').style.width = hardPercent + '%';

    // Update percentages text
    document.getElementById('easyPercent').textContent = easyPercent + '%';
    document.getElementById('mediumPercent').textContent = mediumPercent + '%';
    document.getElementById('hardPercent').textContent = hardPercent + '%';

    // Display recent submissions
    displayRecentSubmissions(data.recent_submissions || []);

    // Show profile container
    showProfile();
}

// Display recent submissions
function displayRecentSubmissions(submissions) {
    const container = document.getElementById('recentSubmissions');

    if (!submissions || submissions.length === 0) {
        container.innerHTML = '<p class="no-data">No recent submissions available</p>';
        return;
    }

    container.innerHTML = submissions
        .slice(0, 10)
        .map(submission => `
            <div class="submission-item">
                <div class="submission-title">${submission.title || 'N/A'}</div>
                <div class="submission-meta">
                    <span class="submission-lang">${submission.lang || 'N/A'}</span>
                    <span class="submission-status">${submission.statusDisplay || 'Submitted'}</span>
                </div>
            </div>
        `)
        .join('');
}

// UI Helper Functions
function showLoading(show) {
    const element = document.getElementById('loading');
    if (show) {
        element.classList.remove('hidden');
    } else {
        element.classList.add('hidden');
    }
}

function hideError() {
    document.getElementById('error').classList.add('hidden');
}

function showError(message) {
    const element = document.getElementById('error');
    element.textContent = message;
    element.classList.remove('hidden');
}

function showProfile() {
    document.getElementById('profileContainer').classList.remove('hidden');
}

function hideProfile() {
    document.getElementById('profileContainer').classList.add('hidden');
}

// Focus input on page load
window.addEventListener('load', () => {
    document.getElementById('username').focus();
});
