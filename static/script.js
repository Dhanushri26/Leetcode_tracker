const API_BASE = '/api';

function switchTab(tab) {
    const singleSection = document.getElementById('singleUserSection');
    const compareSection = document.getElementById('compareUserSection');
    const singleTab = document.getElementById('tab-single');
    const compareTab = document.getElementById('tab-compare');

    hideError();
    hideProfile();
    document.getElementById('compareResults').classList.add('hidden');

    if (tab === 'single') {
        singleSection.classList.remove('hidden');
        compareSection.classList.add('hidden');
        singleTab.classList.add('active');
        compareTab.classList.remove('active');
        document.getElementById('singleUsername').focus();
    } else {
        singleSection.classList.add('hidden');
        compareSection.classList.remove('hidden');
        singleTab.classList.remove('active');
        compareTab.classList.add('active');
        document.getElementById('username1').focus();
    }
}

// Handle Enter key press for single user
function handleKeyPressSingle(event) {
    if (event.key === 'Enter') {
        fetchSingleUser();
    }
}

// Handle Enter key press for compare users
function handleKeyPressCompare(event) {
    if (event.key === 'Enter') {
        compareUsers();
    }
}

// Fetch user data from API
// Fetch a single user's profile data from backend API
async function fetchProfile(username) {
    try {
        const resp = await fetch(`${API_BASE}/leetcode/${username}`);
        const data = await resp.json();
        return data;
    } catch (e) {
        return { error: 'Network error while fetching ' + username };
    }
}

// Fetch and display a single user's profile
async function fetchSingleUser() {
    const username = document.getElementById('singleUsername').value.trim();

    if (!username) {
        showError('Please enter a LeetCode username');
        return;
    }

    hideError();
    showLoading(true);
    hideProfile();
    document.getElementById('compareResults').classList.add('hidden');

    try {
        const data = await fetchProfile(username);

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

// Compare up to 3 users and display a comparison table
async function compareUsers() {
    const u1 = document.getElementById('username1').value.trim();
    const u2 = document.getElementById('username2').value.trim();
    const u3 = document.getElementById('username3').value.trim();

    const usernames = [u1, u2, u3].filter(u => u !== '');

    if (usernames.length < 2) {
        showError('Please enter at least two usernames to compare');
        return;
    }

    hideError();
    showLoading(true);
    hideProfile();
    document.getElementById('compareResults').classList.add('hidden');

    try {
        // Fetch all profiles concurrently
        const promises = usernames.map(u => fetchProfile(u));
        const results = await Promise.all(promises);

        // Check for errors
        const anyError = results.find(r => r && r.error);
        if (anyError) {
            showError(anyError.error || 'One or more users not found');
            return;
        }

        // Build sets of solved slugs from recent submissions
        const userSets = results.map(r => {
            const arr = (r.recent_submissions || []).filter(s => s.titleSlug).map(s => s.titleSlug);
            return new Set(arr);
        });

        // Build union of all problems seen in recent submissions
        const slugToTitle = {};
        results.forEach(r => {
            (r.recent_submissions || []).forEach(s => {
                if (s.titleSlug) slugToTitle[s.titleSlug] = s.title || slugToTitle[s.titleSlug] || s.titleSlug;
            });
        });

        // Convert to array and sort by title
        const allSlugs = Object.keys(slugToTitle).sort((a,b)=> slugToTitle[a].localeCompare(slugToTitle[b]));

        // Render user summary cards
        renderUserCards(results);

        // Render comparison table
        renderComparisonTable(allSlugs, slugToTitle, usernames, userSets);

        document.getElementById('compareResults').classList.remove('hidden');

    } catch (err) {
        console.error(err);
        showError('An error occurred while comparing users');
    } finally {
        showLoading(false);
    }
}

// Render small cards for each user at top of comparison
function renderUserCards(users) {
    const container = document.getElementById('userCards');
    container.innerHTML = '';

    users.forEach(u => {
        const card = document.createElement('div');
        card.className = 'stat-card';
        card.style.minWidth = '180px';
        card.style.padding = '16px';
        card.innerHTML = `
            <div style="font-weight:700;color:var(--accent-color);">${u.username}</div>
            <div style="font-size:14px;color:var(--text-secondary);margin-top:6px;">Solved: <strong style="color:var(--text-primary);">${u.total_solved||0}</strong></div>
            <div style="font-size:13px;color:var(--text-secondary);">Easy: ${u.easy_solved||0} • Medium: ${u.medium_solved||0} • Hard: ${u.hard_solved||0}</div>
        `;
        container.appendChild(card);
    });
}

// Render comparison table of problems vs users
function renderComparisonTable(slugs, slugToTitle, usernames, userSets) {
    const container = document.getElementById('comparisonTableContainer');
    if (!slugs || slugs.length === 0) {
        container.innerHTML = '<p class="no-data">No recent solved problems found to compare.</p>';
        return;
    }

    let html = '<div style="overflow:auto;"><table style="width:100%;border-collapse:collapse;min-width:720px;">';
    // header
    html += '<thead><tr style="text-align:left;border-bottom:1px solid var(--border-color);">';
    html += '<th style="padding:10px 8px;">Problem</th>';
    usernames.forEach(u => { html += `<th style="padding:10px 8px;">${u}</th>`; });
    html += '</tr></thead>';

    // rows
    html += '<tbody>';
    slugs.forEach(slug => {
        const title = slugToTitle[slug] || slug;
        html += `<tr style="border-bottom:1px solid rgba(255,255,255,0.03);">`;
        html += `<td style="padding:10px 8px;"><a href=\"https://leetcode.com/problems/${slug}/\" target=\"_blank\" style=\"color:var(--accent-color);font-weight:600;\">${title}</a><div style=\"color:var(--text-secondary);font-size:12px;\">/${slug}</div></td>`;
        usernames.forEach((u,i) => {
            const solved = userSets[i].has(slug);
            const mark = solved ? '✅' : '—';
            html += `<td style="padding:10px 8px;text-align:center;">${mark}</td>`;
        });
        html += '</tr>';
    });
    html += '</tbody></table></div>';

    container.innerHTML = html;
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
    document.getElementById('singleUsername').focus();
});
