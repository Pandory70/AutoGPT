/**
 * app.js — Game state machine and API communication
 *
 * States: SETUP → PLAYING
 */

const API_BASE = 'http://localhost:8000';

// ── Game state ──────────────────────────────────────────────────────────────
let state = {
  phase: 'SETUP',      // 'SETUP' | 'PLAYING'
  sessionId: null,
  player: null,
  currentRegion: null,
  isLoading: false,
};

// ── DOM refs ────────────────────────────────────────────────────────────────
const setupScreen      = document.getElementById('setup-screen');
const playerNameInput  = document.getElementById('player-name');
const playerStatusSel  = document.getElementById('player-status');
const startBtn         = document.getElementById('start-btn');
const setupError       = document.getElementById('setup-error');

const playerInfo       = document.getElementById('player-info');
const regionName       = document.getElementById('region-name');
const regionCity       = document.getElementById('region-city');
const regionDesc       = document.getElementById('region-desc');

const narrativeHistory = document.getElementById('narrative-history');
const actionInput      = document.getElementById('action-input');
const sendBtn          = document.getElementById('send-btn');

// ── Helpers ─────────────────────────────────────────────────────────────────
function addMessage(type, text) {
  const div = document.createElement('div');
  div.className = `msg-${type}`;
  div.textContent = text;
  narrativeHistory.appendChild(div);
  narrativeHistory.scrollTop = narrativeHistory.scrollHeight;
  return div;
}

function showLoading() {
  const div = document.createElement('div');
  div.className = 'msg-loading';
  div.innerHTML = '<span></span><span></span><span></span>';
  div.id = 'loading-indicator';
  narrativeHistory.appendChild(div);
  narrativeHistory.scrollTop = narrativeHistory.scrollHeight;
}

function hideLoading() {
  const el = document.getElementById('loading-indicator');
  if (el) el.remove();
}

function setLoading(val) {
  state.isLoading = val;
  sendBtn.disabled = val;
  actionInput.disabled = val;
}

function updateRegionBar(region) {
  regionName.textContent = region.name;
  regionCity.textContent = `⚑  ${region.capital}`;
  regionDesc.textContent = region.description;
}

function updatePlayerInfo() {
  const statusLabels = { peasant: 'Paysan', noble: 'Noble', king: 'Roi' };
  const label = statusLabels[state.player.status] || state.player.status;
  playerInfo.innerHTML = `<span>${state.player.name}</span> — ${label}`;
}

async function apiFetch(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || `HTTP ${res.status}`);
  }
  return res.json();
}

// ── Setup phase ─────────────────────────────────────────────────────────────
startBtn.addEventListener('click', async () => {
  const name   = playerNameInput.value.trim();
  const status = playerStatusSel.value;
  setupError.textContent = '';

  if (!name) {
    setupError.textContent = 'Veuillez entrer votre nom.';
    return;
  }

  startBtn.disabled = true;
  startBtn.textContent = 'Chargement…';

  try {
    const data = await apiFetch('/api/game/start', {
      method: 'POST',
      body: JSON.stringify({ name, status }),
    });

    state.sessionId     = data.session_id;
    state.player        = data.player;
    state.currentRegion = data.region;
    state.phase         = 'PLAYING';

    // Update UI
    setupScreen.style.display = 'none';
    updatePlayerInfo();
    updateRegionBar(data.region);
    updateMapState(data.region.id, data.region.neighbors);

    const statusLabels = { peasant: 'paysan', noble: 'noble', king: 'roi' };
    addMessage('system',
      `L'aventure commence — ${name}, ${statusLabels[status] || status} de ${data.region.name}.`
    );
    addMessage('narrator',
      `Bienvenue en ${data.region.name}. Vous vous trouvez à ${data.region.capital}. ` +
      `${data.region.description}. Que faites-vous ?`
    );
    actionInput.focus();

  } catch (err) {
    setupError.textContent = `Erreur : ${err.message}`;
  } finally {
    startBtn.disabled = false;
    startBtn.textContent = 'Commencer l\'aventure';
  }
});

// Allow pressing Enter in the name input to start
playerNameInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') startBtn.click();
});

// ── Region click (from map.js) ───────────────────────────────────────────────
window.onRegionClick = async (regionId) => {
  if (state.phase !== 'PLAYING' || state.isLoading) return;
  if (regionId === state.currentRegion?.id) return;  // already here

  setLoading(true);
  showLoading();

  try {
    const data = await apiFetch('/api/game/move', {
      method: 'POST',
      body: JSON.stringify({ session_id: state.sessionId, region_id: regionId }),
    });

    hideLoading();

    if (!data.ok) {
      addMessage('system error', data.error || 'Déplacement impossible.');
    } else {
      state.currentRegion = data.region;
      state.player.current_region = data.region.id;
      updateRegionBar(data.region);
      updateMapState(data.region.id, data.region.neighbors);
      addMessage('system',
        `Vous voyagez vers ${data.region.name}. Vous arrivez à ${data.region.capital}.`
      );
    }
  } catch (err) {
    hideLoading();
    addMessage('system error', `Erreur de déplacement : ${err.message}`);
  } finally {
    setLoading(false);
  }
};

// ── Action input ─────────────────────────────────────────────────────────────
async function sendAction() {
  if (state.phase !== 'PLAYING' || state.isLoading) return;

  const text = actionInput.value.trim();
  if (!text) return;

  actionInput.value = '';
  addMessage('player', text);
  setLoading(true);
  showLoading();

  try {
    const data = await apiFetch('/api/game/action', {
      method: 'POST',
      body: JSON.stringify({ session_id: state.sessionId, text }),
    });

    hideLoading();
    addMessage('narrator', data.response);

    // Sync region in case narration implied a context change
    if (data.region && data.region.id !== state.currentRegion?.id) {
      state.currentRegion = data.region;
      updateRegionBar(data.region);
      updateMapState(data.region.id, data.region.neighbors);
    }

  } catch (err) {
    hideLoading();
    addMessage('system error', `Erreur : ${err.message}`);
  } finally {
    setLoading(false);
    actionInput.focus();
  }
}

sendBtn.addEventListener('click', sendAction);

actionInput.addEventListener('keydown', e => {
  // Ctrl+Enter or Shift+Enter sends the action
  if (e.key === 'Enter' && (e.ctrlKey || e.shiftKey)) {
    e.preventDefault();
    sendAction();
  }
});

// ── Bootstrap: load map on page load ────────────────────────────────────────
(async function bootstrap() {
  try {
    const regions = await apiFetch('/api/world/regions');
    initMap(regions);
  } catch (err) {
    console.error('Failed to load map data:', err);
    document.getElementById('map-panel').innerHTML =
      `<p style="color:#c0392b;padding:20px;">Impossible de charger la carte.<br>Vérifiez que le backend tourne sur ${API_BASE}</p>`;
  }
})();
