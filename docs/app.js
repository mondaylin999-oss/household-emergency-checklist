const state = {
  data: null,
  scenarioId: 'gobag',
};

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function initials(name) {
  return String(name)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

function readiness(data) {
  const items = data.scenarios.flatMap((scenario) => scenario.items);
  const done = items.filter((item) => item.done).length;
  const pct = items.length ? Math.round((done / items.length) * 100) : 0;
  return { done, total: items.length, pct };
}

function scenarioScore(scenario) {
  const done = scenario.items.filter((item) => item.done).length;
  return { done, total: scenario.items.length, label: done + '/' + scenario.items.length };
}

async function api(path, options) {
  const response = await fetch(path, options);
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || 'Request failed');
  return body;
}

function renderHousehold(data) {
  const members = data.household.members
    .map((member) => {
      return (
        '<article class="member">' +
        '<span class="avatar" aria-hidden="true">' + escapeHtml(initials(member.name)) + '</span>' +
        '<div><strong>' + escapeHtml(member.name) + '</strong>' +
        '<div class="muted">' + escapeHtml(member.role) + '</div>' +
        '<div class="member-notes">' + escapeHtml(member.notes) + '</div></div>' +
        '</article>'
      );
    })
    .join('');
  document.getElementById('household-panel').innerHTML =
    '<div class="panel-head">' +
    '<p class="kicker">Household</p>' +
    '<h2>' + escapeHtml(data.household.name) + '</h2>' +
    '<p class="muted">' + escapeHtml(data.household.address) + '</p>' +
    '</div>' +
    '<div class="meeting-banner">' +
    '<span class="kicker">Meeting point</span>' +
    '<strong>' + escapeHtml(data.household.meetingPoint) + '</strong>' +
    '</div>' +
    '<p class="household-notes muted">' + escapeHtml(data.household.notes) + '</p>' +
    '<div class="member-grid">' + members + '</div>';
}

function renderNav(data) {
  document.getElementById('scenario-nav').innerHTML =
    '<div class="panel-head"><p class="kicker">Plans</p><h2>Scenarios</h2></div>' +
    '<div class="scenario-list">' +
    data.scenarios.map((scenario) => {
      const active = scenario.id === state.scenarioId ? ' active' : '';
      const score = scenarioScore(scenario);
      const pct = score.total ? Math.round((score.done / score.total) * 100) : 0;
      return (
        '<button class="scenario-btn' + active + '" data-id="' + escapeHtml(scenario.id) + '">' +
        '<span class="scenario-copy"><strong>' + escapeHtml(scenario.title) + '</strong>' +
        '<span class="muted">' + score.label + ' ready</span></span>' +
        '<span class="mini-track" aria-hidden="true"><span style="width:' + pct + '%"></span></span>' +
        '</button>'
      );
    }).join('') +
    '</div>';
}

function renderChecklist(data) {
  const scenario = data.scenarios.find((entry) => entry.id === state.scenarioId) || data.scenarios[0];
  state.scenarioId = scenario.id;
  const score = scenarioScore(scenario);
  const items = scenario.items.map((item) => {
    return '<div class="item' + (item.done ? ' done' : '') + '">' +
      '<label><input type="checkbox" data-id="' + escapeHtml(item.id) + '"' + (item.done ? ' checked' : '') + ' />' +
      '<span class="label">' + escapeHtml(item.label) + '</span></label>' +
      '<span class="owner-chip">' + escapeHtml(item.owner) + '</span></div>';
  }).join('');
  const owners = data.household.members.map((member) => '<option>' + escapeHtml(member.name) + '</option>').join('');
  document.getElementById('checklist-panel').innerHTML =
    '<div class="panel-head checklist-head">' +
    '<div><p class="kicker">Checklist</p><h2>' + escapeHtml(scenario.title) + '</h2>' +
    '<p class="muted">' + escapeHtml(scenario.summary) + '</p></div>' +
    '<p class="scenario-count">' + score.done + ' of ' + score.total + ' ready</p>' +
    '</div>' +
    '<div class="item-list">' + items + '</div>' +
    '<form class="add" id="add-form">' +
    '<input name="label" placeholder="Add a household item" required />' +
    '<select name="owner" aria-label="Item owner">' + owners + '</select>' +
    '<button type="submit">Add item</button>' +
    '</form>';
}

function renderContacts(data) {
  document.getElementById('contacts-panel').innerHTML =
    '<div class="panel-head"><p class="kicker">Reach someone</p><h2>Emergency contacts</h2></div>' +
    '<div class="contact-grid">' +
    data.contacts.map((contact) => {
      return (
        '<article class="contact">' +
        '<div><strong>' + escapeHtml(contact.name) + '</strong>' +
        '<div class="muted">' + escapeHtml(contact.kind) + '</div></div>' +
        '<a class="phone" href="tel:' + escapeHtml(String(contact.phone).replace(/\s+/g, '')) + '">' +
        escapeHtml(contact.phone) + '</a>' +
        '</article>'
      );
    }).join('') +
    '</div>';
}

function renderScore(data) {
  const score = readiness(data);
  document.getElementById('score-value').textContent = score.pct + '%';
  document.getElementById('score-detail').textContent = score.done + ' of ' + score.total + ' items ready';
  const bar = document.getElementById('score-bar');
  if (bar) bar.style.width = score.pct + '%';
}

function render() {
  const data = state.data;
  renderScore(data);
  renderHousehold(data);
  renderNav(data);
  renderChecklist(data);
  renderContacts(data);
}

async function load() {
  state.data = await api('/api/state');
  render();
}

document.addEventListener('click', async (event) => {
  const button = event.target.closest('.scenario-btn');
  if (!button) return;
  state.scenarioId = button.dataset.id;
  render();
});

document.addEventListener('change', async (event) => {
  if (event.target.matches('input[type="checkbox"][data-id]')) {
    state.data = await api('/api/items/toggle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: event.target.dataset.id, done: event.target.checked }),
    });
    render();
  }
});

document.addEventListener('submit', async (event) => {
  if (event.target.id !== 'add-form') return;
  event.preventDefault();
  const form = event.target;
  state.data = await api('/api/items', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      scenarioId: state.scenarioId,
      label: form.label.value,
      owner: form.owner.value,
    }),
  });
  render();
});

document.getElementById('reset-btn').addEventListener('click', async () => {
  state.data = await api('/api/reset', { method: 'POST' });
  state.scenarioId = 'gobag';
  render();
});

load().catch((err) => {
  document.getElementById('score-detail').textContent = err.message;
});
