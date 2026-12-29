const API_URL = 'https://script.google.com/macros/s/AKfycbzy_Tymd20CFLx3IZFElzVhe1tPlAbQqdms_jopYZCEqrXBRxozSMkUYlXNhJfE2iOBvg/exec';
const TOKEN = 'mimivetoa2027'; // Your secret token

let todayData = null;

// ─── API calls ───────────────────────────────────────────────────────────────

async function apiGet(action) {
    const url = `${API_URL}?action=${action}&token=${TOKEN}`;
    const response = await fetch(url);
    return response.json();
}

async function apiPost(data) {
    const response = await fetch(API_URL, {
        method: 'POST',
        body: JSON.stringify({ ...data, token: TOKEN })
    });
    return response.json();
}

// ─── Load today ───────────────────────────────────────────────────────────────

async function loadToday() {
    document.getElementById('loading').classList.remove('hidden');
    document.getElementById('rest-day-screen').classList.add('hidden');
    document.getElementById('workout-screen').classList.add('hidden');

    try {
        const [todayResult, streakResult] = await Promise.all([
            apiGet('getToday'),
            apiGet('getStreak')
        ]);

        todayData = todayResult;
        const streak = streakResult.streak || 0;

        document.getElementById('loading').classList.add('hidden');

        if (todayData.isRestDay) {
            showRestDay(streak);
        } else {
            showWorkout(streak);
        }

    } catch (error) {
        document.getElementById('loading').textContent = 'Virhe ladattaessa tietoja.';
        console.error(error);
    }
}

// ─── Rest day screen ──────────────────────────────────────────────────────────

function showRestDay(streak) {
    document.getElementById('rest-day-screen').classList.remove('hidden');
    document.getElementById('rest-streak').textContent = streak > 0 ? `🔥 ${streak} päivän putki` : '';
}

// ─── Workout screen ───────────────────────────────────────────────────────────

function showWorkout(streak) {
    const target = Number(todayData.target) || 0;
    const done = Number(todayData.done) || 0;
    const remaining = Math.max(0, target - done);
    const percentage = target > 0 ? Math.min(100, (done / target) * 100) : 0;
    const completed = done >= target && target > 0;

    // Date
    const dateStr = new Date().toLocaleDateString('fi-FI', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        timeZone: 'Europe/Helsinki'
    });
    document.getElementById('today-date').textContent = dateStr;

    // Target
    document.getElementById('target-number').textContent = target;
    document.getElementById('target-number-2').textContent = target;

    // Progress
    document.getElementById('done-number').textContent = done;
    document.getElementById('remaining-number').textContent = completed ? 'Valmis! ✅' : `${remaining} jäljellä`;

    // Progress bar
    const bar = document.getElementById('progress-bar');
    bar.style.width = percentage + '%';
    if (completed) bar.classList.add('completed');
    else bar.classList.remove('completed');

    // Completed banner
    if (completed) {
        document.getElementById('completed-banner').classList.remove('hidden');
    } else {
        document.getElementById('completed-banner').classList.add('hidden');
    }

    // Streak
    document.getElementById('workout-streak').textContent = streak > 0 ? `🔥 ${streak} päivän putki` : '';

    document.getElementById('workout-screen').classList.remove('hidden');
}

// ─── Add reps ─────────────────────────────────────────────────────────────────

async function addReps(reps) {
    if (!todayData || todayData.isRestDay) return;

    try {
        const result = await apiPost({
            action: 'addReps',
            reps: reps
        });

        if (result.success) {
            todayData.done = result.done;
            const streakResult = await apiGet('getStreak');
            showWorkout(streakResult.streak || 0);
        }

    } catch (error) {
        console.error(error);
        alert('Virhe tallennuksessa!');
    }
}

async function addCustomReps() {
    const input = document.getElementById('custom-reps');
    const reps = parseInt(input.value);

    if (!reps || reps < 1) {
        alert('Syötä toistomäärä!');
        return;
    }

    input.value = '';
    await addReps(reps);
}

// ─── Init ────────────────────────────────────────────────────────────────────

window.onload = () => {
    loadToday();
};
