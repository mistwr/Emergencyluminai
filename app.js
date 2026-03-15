/* ═══════════════════════════════════════════════════════
   LUMINAI Emergency — app.js
   Map · Ollama LLM · Emergency Rules · POI System
═══════════════════════════════════════════════════════ */

'use strict';

// ── State ────────────────────────────────────────────────
const State = {
  map: null,
  userPos: null,
  pois: [],
  categories: {},
  markers: [],
  activeFilters: new Set(),
  ollama: {
    url: localStorage.getItem('ollamaUrl') || '',
    model: localStorage.getItem('ollamaModel') || 'mistral',
    online: false
  },
  chatHistory: []
};

// ── Init ─────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  initMap();
  await loadPOIs();
  initChat();
  initTabs();
  initFilters();
  initModals();
  initNearby();
  checkOllama();
  getUserLocation();
  showWelcome();
});

// ═══════════════════════════════════════════════════════
// MAP
// ═══════════════════════════════════════════════════════

function initMap() {
  State.map = L.map('map', {
    center: [38.7169, -9.1399],
    zoom: 11,
    zoomControl: true,
    attributionControl: false
  });

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© OpenStreetMap'
  }).addTo(State.map);

  L.control.attribution({ prefix: '' }).addTo(State.map);
  State.map.on('click', () => hidePOIDetail());
}

function createMarkerIcon(category) {
  const cats = State.categories;
  const cat = cats[category] || { color: '#888', icon: '📍' };
  return L.divIcon({
    className: '',
    html: `<div style="
      width:34px;height:34px;border-radius:50% 50% 50% 0;
      background:${cat.color};transform:rotate(-45deg);
      border:2px solid rgba(255,255,255,0.4);
      box-shadow:0 2px 8px rgba(0,0,0,0.5);
      display:flex;align-items:center;justify-content:center;">
      <span style="transform:rotate(45deg);font-size:15px;line-height:1">${cat.icon}</span>
    </div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 34],
    popupAnchor: [0, -36]
  });
}

function renderMarkers(filter = null) {
  // Clear existing
  State.markers.forEach(m => State.map.removeLayer(m));
  State.markers = [];

  const pois = filter
    ? State.pois.filter(p => p.category === filter || State.activeFilters.has(p.category))
    : State.pois.filter(p => State.activeFilters.size === 0 || State.activeFilters.has(p.category));

  pois.forEach(poi => {
    const marker = L.marker([poi.lat, poi.lon], {
      icon: createMarkerIcon(poi.category)
    }).addTo(State.map);

    marker.on('click', () => showPOIDetail(poi));
    State.markers.push(marker);
  });
}

function showPOIDetail(poi) {
  const cat = State.categories[poi.category] || {};
  const dist = State.userPos
    ? `<p style="color:var(--text-dim);font-size:11px">📏 ${calcDistance(State.userPos, poi).toFixed(1)} km de distância</p>`
    : '';

  document.getElementById('poiDetailContent').innerHTML = `
    <h4>${cat.icon || '📍'} ${poi.name}</h4>
    <div class="poi-cat">${cat.label || poi.category} · ${poi.city}</div>
    ${dist}
    ${poi.notes ? `<div class="poi-notes">${poi.notes}</div>` : ''}
    ${poi.phone ? `<div class="poi-phone">📞 <a href="tel:${poi.phone}">${poi.phone}</a></div>` : ''}
    <div class="poi-actions">
      <button onclick="navigateToPOI(${poi.lat},${poi.lon})">🗺 Ver no mapa</button>
      <button onclick="askAIAboutPOI('${poi.name.replace(/'/g, "\\'")}')">⬡ Perguntar ao AI</button>
      ${poi.phone ? `<button onclick="window.location='tel:${poi.phone}'">📞 Ligar</button>` : ''}
    </div>
  `;
  document.getElementById('poiDetail').style.display = 'block';
  State.map.setView([poi.lat, poi.lon], 15, { animate: true });
}

function hidePOIDetail() {
  document.getElementById('poiDetail').style.display = 'none';
}

function navigateToPOI(lat, lon) {
  State.map.setView([lat, lon], 16, { animate: true });
  hidePOIDetail();
}

function askAIAboutPOI(name) {
  hidePOIDetail();
  setTab('chat');
  document.getElementById('chatInput').value = `Informações sobre ${name} em caso de emergência`;
  sendMessage();
}

// ═══════════════════════════════════════════════════════
// POI DATA
// ═══════════════════════════════════════════════════════

async function loadPOIs() {
  try {
    const res = await fetch('pois.json');
    const data = await res.json();
    State.pois = data.pois;
    State.categories = data.categories;
    renderMarkers();
  } catch (e) {
    console.error('Failed to load POIs:', e);
  }
}

// ═══════════════════════════════════════════════════════
// GEOLOCATION
// ═══════════════════════════════════════════════════════

function getUserLocation() {
  if (!navigator.geolocation) return;
  navigator.geolocation.watchPosition(pos => {
    State.userPos = { lat: pos.coords.latitude, lon: pos.coords.longitude };

    if (!State.userMarker) {
      const pulseIcon = L.divIcon({
        className: '',
        html: `<div style="
          width:16px;height:16px;border-radius:50%;
          background:#00E5FF;
          box-shadow:0 0 0 4px rgba(0,229,255,0.3), 0 0 12px rgba(0,229,255,0.5);
          animation:pulse 2s infinite;"></div>`,
        iconSize: [16, 16],
        iconAnchor: [8, 8]
      });
      State.userMarker = L.marker([State.userPos.lat, State.userPos.lon], { icon: pulseIcon })
        .addTo(State.map);
      State.map.setView([State.userPos.lat, State.userPos.lon], 13);
    } else {
      State.userMarker.setLatLng([State.userPos.lat, State.userPos.lon]);
    }
  }, null, { enableHighAccuracy: true });
}

document.getElementById('btnLocate').addEventListener('click', () => {
  if (State.userPos) {
    State.map.setView([State.userPos.lat, State.userPos.lon], 14, { animate: true });
  } else {
    getUserLocation();
  }
});

function calcDistance(from, to) {
  const R = 6371;
  const dLat = (to.lat - from.lat) * Math.PI / 180;
  const dLon = (to.lon - from.lon) * Math.PI / 180;
  const a = Math.sin(dLat/2)**2 +
    Math.cos(from.lat * Math.PI/180) * Math.cos(to.lat * Math.PI/180) *
    Math.sin(dLon/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

// ═══════════════════════════════════════════════════════
// OLLAMA LLM
// ═══════════════════════════════════════════════════════

async function checkOllama() {
  if (!State.ollama.url) {
    setAIStatus(false);
    return;
  }
  try {
    const res = await fetch(`${State.ollama.url}/api/tags`, {
      signal: AbortSignal.timeout(3000)
    });
    State.ollama.online = res.ok;
    setAIStatus(res.ok);
  } catch {
    State.ollama.online = false;
    setAIStatus(false);
  }
}

function setAIStatus(online) {
  const dot = document.getElementById('statusDot');
  const txt = document.getElementById('aiStatusText');
  if (online) {
    dot.className = 'status-dot online';
    txt.textContent = `🟢 LUMIN AI online — Ollama ${State.ollama.model}`;
  } else {
    dot.className = 'status-dot offline';
    txt.textContent = '🔴 Modo offline — regras de emergência ativas';
  }
}

async function askOllama(userMessage) {
  const systemPrompt = `És o LUMIN AI, um assistente de emergência e sobrevivência.
O teu objetivo é guiar pessoas em situações de crise: guerras, catástrofes, desastres naturais.
Respondes sempre em português europeu, de forma clara, direta e tranquilizadora.
Tens conhecimento de:
- Primeiros socorros e medicina de emergência
- Pontos de emergência: hospitais, abrigos, bunkers, geradores, água potável
- Sobrevivência urbana e rural
- Procedimentos de evacuação
- Comunicações de emergência
Sempre que possível, dá passos concretos e numerados.
Número de emergência em Portugal: 112.`;

  const messages = [
    { role: 'system', content: systemPrompt },
    ...State.chatHistory.slice(-6),
    { role: 'user', content: userMessage }
  ];

  const res = await fetch(`${State.ollama.url}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: State.ollama.model,
      messages,
      stream: false
    }),
    signal: AbortSignal.timeout(30000)
  });

  if (!res.ok) throw new Error('Ollama error');
  const data = await res.json();
  return data.message?.content || 'Sem resposta';
}

// ═══════════════════════════════════════════════════════
// OFFLINE EMERGENCY AI (regras)
// ═══════════════════════════════════════════════════════

function offlineAI(query) {
  const q = query.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  // Hospital / ferimento
  if (/hospital|ferid|sangue|dor|acidente|fratur|osso|inconscient|desmai/.test(q)) {
    const h = getNearestByCategory('hospital');
    return `**🏥 Emergência médica**\n\nLiga imediatamente para o **112**.\n\n${
      h ? `**Hospital mais próximo identificado:**\n📍 ${h.name} — ${h.city}\n📞 ${h.phone || '112'}` : ''
    }\n\n**Enquanto esperas:**\n1. Mantém o ferido deitado e quieto\n2. Se houver hemorragia, pressiona com pano limpo\n3. Não mexas em fraturas suspeitas\n4. Mantém-te em linha com o 112`;
  }

  // Abrigo / guerra / bombardeamento
  if (/guerra|bomba|ataque|abrigo|bunker|refugio|evacuac|missil|sirene/.test(q)) {
    const s = getNearestByCategory('shelter') || getNearestByCategory('bunker');
    return `**🛡️ Protocolo de abrigo de emergência**\n\n${
      s ? `**Abrigo mais próximo:**\n📍 ${s.name}\n📞 ${s.phone || 'Proteção Civil: 217 500 700'}` : ''
    }\n\n**Ações imediatas:**\n1. Afasta-te de janelas e portas externas\n2. Desce para cave ou piso térreo interior\n3. Leva água, documentos e medicação essencial\n4. Liga ao 112 ou Proteção Civil: **217 500 700**\n5. Segue instruções das autoridades\n\n**Não uses elevadores durante alertas**`;
  }

  // Água
  if (/agua|beber|hidrat|sede|filtrar|potavel/.test(q)) {
    const w = getNearestByCategory('water');
    return `**💧 Água potável de emergência**\n\n${
      w ? `**Ponto de água próximo:**\n📍 ${w.name}` : ''
    }\n\n**Como obter água segura:**\n1. **Ferver** durante 1 minuto elimina bactérias\n2. **Lixívia** (8 gotas por litro) — aguardar 30 min\n3. Chuva recolhida em superfície limpa é geralmente segura\n4. Evita água corrente após catástrofes (pode estar contaminada)\n\n**Reserva mínima:** 2 litros por pessoa por dia`;
  }

  // Fogo / bombeiros
  if (/fogo|incend|fumo|chamas|bombeiro/.test(q)) {
    const f = getNearestByCategory('fire');
    return `**🚒 Incêndio — protocolo de emergência**\n\nLiga **112** imediatamente.\n\n${
      f ? `**Bombeiros mais próximos:**\n📍 ${f.name}\n📞 112` : ''
    }\n\n**Regra RACE:**\n1. **R**etira todas as pessoas\n2. **A**visa — aciona alarme\n3. **C**onfina — fecha portas\n4. **E**xtingue — se for seguro\n\n**Nunca uses elevadores. Mantém-te rente ao chão sob fumo**`;
  }

  // Gerador / eletricidade
  if (/eletric|gerador|luz|corrente|bateria|energia/.test(q)) {
    const g = getNearestByCategory('generator');
    return `**⚡ Falha elétrica de emergência**\n\n${
      g ? `**Gerador/subestação próxima:**\n📍 ${g.name}` : ''
    }\n\n**Prioridades sem eletricidade:**\n1. Carrega todos os telemóveis agora\n2. Conserva alimentos — frigorífico aguenta 4h fechado\n3. Usa lanternas em vez de velas (risco de incêndio)\n4. Mantém power banks carregados\n5. Rádio AM/FM funciona sem internet\n\n**Não ligues geradores em espaços fechados** (monóxido de carbono)`;
  }

  // Polícia / segurança
  if (/policia|gnr|seguranca|assalto|perigo|ameac|crime/.test(q)) {
    const p = getNearestByCategory('police');
    return `**🚔 Segurança — contacto urgente**\n\nLiga **112** para emergência.\n\n${
      p ? `**Esquadra próxima:**\n📍 ${p.name}\n📞 112` : ''
    }\n\n**Em caso de perigo imediato:**\n1. Liga 112 e mantém linha aberta\n2. Afasta-te da ameaça para local fechado\n3. Não confrontes — segurança primeiro\n4. Se possível, envia SMS à GNR: **112**`;
  }

  // Farmácia / medicação
  if (/farmac|medicament|comprimid|insulina|medicac/.test(q)) {
    const ph = getNearestByCategory('pharmacy');
    return `**💊 Medicação de emergência**\n\n${
      ph ? `**Farmácia próxima:**\n📍 ${ph.name}` : ''
    }\n\n**Kit de emergência mínimo:**\n1. Analgésicos (paracetamol, ibuprofeno)\n2. Antihistamínico (alergias)\n3. Desinfetante e pensos\n4. Medicação crónica (reserva 7 dias)\n5. Termómetro\n\n**SNS 24 (aconselhamento médico):** **808 24 24 24**`;
  }

  // Combustível
  if (/gasolina|gasoleo|combustivel|carro|veiculo|fuga/.test(q)) {
    const f = getNearestByCategory('fuel');
    return `**⛽ Combustível de emergência**\n\n${
      f ? `**Posto próximo:** 📍 ${f.name}` : ''
    }\n\n**Dicas de evacuação por viatura:**\n1. Mantém sempre o depósito acima de meio cheio\n2. Em evacuação, segue rotas alternativas (evita autoestradas entupidas)\n3. Leva bidão de reserva (5L) se possível\n4. Desliga AC para poupar combustível`;
  }

  // Hospital mais próximo genérico
  if (/proximo|perto|mais perto|onde|localiz|encontr/.test(q)) {
    const poi = getNearestPOI();
    if (poi) {
      const cat = State.categories[poi.category] || {};
      return `**📍 Ponto de emergência mais próximo**\n\n${cat.icon} **${poi.name}**\n📍 ${poi.city}\n${poi.phone ? `📞 ${poi.phone}` : ''}\n\n${poi.notes || ''}\n\nVê no mapa — marcador visível na tua área.`;
    }
  }

  // Resposta geral
  return `**⬡ LUMIN AI — Modo offline ativo**\n\nEstou a funcionar com base de regras de emergência.\n\n**Contactos de emergência Portugal:**\n🆘 Emergência geral: **112**\n🏥 SNS 24: **808 24 24 24**\n🛡 Proteção Civil: **217 500 700**\n🚒 Bombeiros: **112**\n🚔 PSP/GNR: **112**\n\nPodes perguntar sobre:\n• Hospitais, abrigos, bunkers próximos\n• Primeiros socorros\n• Protocolo de guerra/ataque\n• Água, alimentos, geradores\n• Evacuação\n\n*Para IA completa (Mistral), configura o Ollama* →`;
}

function getNearestByCategory(category) {
  if (!State.userPos) {
    return State.pois.find(p => p.category === category);
  }
  return State.pois
    .filter(p => p.category === category)
    .sort((a, b) => calcDistance(State.userPos, a) - calcDistance(State.userPos, b))[0];
}

function getNearestPOI() {
  if (!State.userPos || !State.pois.length) return State.pois[0];
  return [...State.pois].sort((a, b) =>
    calcDistance(State.userPos, a) - calcDistance(State.userPos, b))[0];
}

// ═══════════════════════════════════════════════════════
// CHAT
// ═══════════════════════════════════════════════════════

function initChat() {
  document.getElementById('btnSend').addEventListener('click', sendMessage);
  document.getElementById('chatInput').addEventListener('keydown', e => {
    if (e.key === 'Enter') sendMessage();
  });
}

async function sendMessage() {
  const input = document.getElementById('chatInput');
  const text = input.value.trim();
  if (!text) return;
  input.value = '';

  appendMessage('user', text);
  State.chatHistory.push({ role: 'user', content: text });

  const typingId = appendMessage('ai', '...', true);

  let response;
  try {
    if (State.ollama.online && State.ollama.url) {
      response = await askOllama(text);
    } else {
      // pequeno delay para parecer natural
      await new Promise(r => setTimeout(r, 400));
      response = offlineAI(text);
    }
  } catch (e) {
    State.ollama.online = false;
    setAIStatus(false);
    response = offlineAI(text);
  }

  removeMessage(typingId);
  appendMessage('ai', response);
  State.chatHistory.push({ role: 'assistant', content: response });
}

function appendMessage(role, text, isTyping = false) {
  const id = 'msg-' + Date.now();
  const div = document.createElement('div');
  div.className = `msg ${role}${isTyping ? ' typing' : ''}`;
  div.id = id;

  if (role === 'ai') {
    div.innerHTML = `<div class="msg-header">⬡ LUMIN AI</div>` +
      (isTyping ? '⬡ &nbsp;a pensar...' : marked.parse(text));
  } else {
    div.textContent = text;
  }

  document.getElementById('chatMessages').appendChild(div);
  div.scrollIntoView({ behavior: 'smooth', block: 'end' });
  return id;
}

function removeMessage(id) {
  document.getElementById(id)?.remove();
}

function showWelcome() {
  appendMessage('ai',
    `**🛰 LUMIN AI Emergency — Online**\n\n` +
    `Sistema de guia de sobrevivência com **${State.pois.length || 30}+ pontos de emergência** mapeados.\n\n` +
    `**Podes perguntar:**\n` +
    `• "Hospital mais próximo"\n` +
    `• "O que fazer em caso de ataque?"\n` +
    `• "Onde encontrar água potável?"\n` +
    `• "Protocolo de evacuação"\n` +
    `• "Primeiros socorros para hemorragia"\n\n` +
    `*Para IA completa com Mistral, configura o Ollama →*`
  );
}

// ═══════════════════════════════════════════════════════
// NEARBY
// ═══════════════════════════════════════════════════════

function initNearby() {
  document.getElementById('btnFindNearest').addEventListener('click', findNearest);
}

function findNearest() {
  const cat = document.getElementById('nearbyCategory').value;
  const list = document.getElementById('nearbyList');
  list.innerHTML = '';

  let filtered = cat === 'all' ? [...State.pois] : State.pois.filter(p => p.category === cat);

  if (State.userPos) {
    filtered.sort((a, b) => calcDistance(State.userPos, a) - calcDistance(State.userPos, b));
  }

  filtered.slice(0, 10).forEach(poi => {
    const cat = State.categories[poi.category] || {};
    const dist = State.userPos ? `${calcDistance(State.userPos, poi).toFixed(1)} km` : poi.city;
    const div = document.createElement('div');
    div.className = 'nearby-item';
    div.innerHTML = `
      <div class="poi-icon">${cat.icon || '📍'}</div>
      <div class="poi-info">
        <div class="poi-name">${poi.name}</div>
        <div class="poi-dist">📏 ${dist} · ${poi.city}</div>
        ${poi.phone ? `<div class="poi-phone">📞 ${poi.phone}</div>` : ''}
      </div>
    `;
    div.addEventListener('click', () => {
      showPOIDetail(poi);
      State.map.setView([poi.lat, poi.lon], 15, { animate: true });
    });
    list.appendChild(div);
  });

  if (filtered.length === 0) {
    list.innerHTML = '<p style="color:var(--text-dim);padding:12px">Nenhum ponto encontrado.</p>';
  }
}

// ═══════════════════════════════════════════════════════
// TABS
// ═══════════════════════════════════════════════════════

function initTabs() {
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => setTab(tab.dataset.tab));
  });
}

function setTab(name) {
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === name));
  document.querySelectorAll('.tab-content').forEach(c => c.classList.toggle('active', c.id === `tab-${name}`));
}

// ═══════════════════════════════════════════════════════
// FILTERS
// ═══════════════════════════════════════════════════════

function initFilters() {
  document.getElementById('btnFilter').addEventListener('click', () => {
    buildFilterGrid();
    document.getElementById('modalFilter').classList.add('open');
  });
  document.getElementById('btnApplyFilter').addEventListener('click', () => {
    document.getElementById('modalFilter').classList.remove('open');
    renderMarkers();
  });
  document.getElementById('btnCloseFilter').addEventListener('click', () => {
    document.getElementById('modalFilter').classList.remove('open');
  });
}

function buildFilterGrid() {
  const grid = document.getElementById('filterGrid');
  grid.innerHTML = '';
  Object.entries(State.categories).forEach(([key, cat]) => {
    const div = document.createElement('div');
    div.className = `filter-item ${State.activeFilters.has(key) || State.activeFilters.size === 0 ? 'active' : ''}`;
    div.innerHTML = `<span>${cat.icon}</span><span>${cat.label}</span>`;
    div.addEventListener('click', () => {
      if (State.activeFilters.has(key)) {
        State.activeFilters.delete(key);
      } else {
        State.activeFilters.add(key);
      }
      div.classList.toggle('active', State.activeFilters.has(key));
    });
    grid.appendChild(div);
  });
}

// ═══════════════════════════════════════════════════════
// MODALS
// ═══════════════════════════════════════════════════════

function initModals() {
  // Ollama config
  document.getElementById('btnConfigOllama').addEventListener('click', openOllamaModal);
  document.getElementById('btnSettings').addEventListener('click', openOllamaModal);
  document.getElementById('btnCloseModal').addEventListener('click', () => {
    document.getElementById('modalOllama').classList.remove('open');
  });
  document.getElementById('btnSaveOllama').addEventListener('click', saveOllama);
  document.getElementById('btnTestOllama').addEventListener('click', testOllama);

  // POI detail close
  document.getElementById('closePoiDetail').addEventListener('click', hidePOIDetail);

  // Pre-fill
  document.getElementById('ollamaUrl').value = State.ollama.url;
  document.getElementById('ollamaModel').value = State.ollama.model;
}

function openOllamaModal() {
  document.getElementById('ollamaUrl').value = State.ollama.url;
  document.getElementById('ollamaModel').value = State.ollama.model;
  document.getElementById('ollamaTestResult').textContent = '';
  document.getElementById('modalOllama').classList.add('open');
}

async function testOllama() {
  const url = document.getElementById('ollamaUrl').value.trim();
  const result = document.getElementById('ollamaTestResult');
  result.textContent = '⏳ A testar...';
  result.className = 'test-result';
  try {
    const res = await fetch(`${url}/api/tags`, { signal: AbortSignal.timeout(5000) });
    if (res.ok) {
      const data = await res.json();
      const models = data.models?.map(m => m.name).join(', ') || 'nenhum';
      result.textContent = `✅ Ligado! Modelos: ${models}`;
      result.className = 'test-result ok';
    } else {
      throw new Error('HTTP ' + res.status);
    }
  } catch (e) {
    result.textContent = `❌ Falhou: ${e.message}. Verifica o IP e porta 11434.`;
    result.className = 'test-result err';
  }
}

function saveOllama() {
  State.ollama.url = document.getElementById('ollamaUrl').value.trim();
  State.ollama.model = document.getElementById('ollamaModel').value.trim() || 'mistral';
  localStorage.setItem('ollamaUrl', State.ollama.url);
  localStorage.setItem('ollamaModel', State.ollama.model);
  document.getElementById('modalOllama').classList.remove('open');
  checkOllama();
}
