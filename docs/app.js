const state = {
  data: null,
  scenarioId: 'gobag',
};

function readiness(data) {
  const items = data.scenarios.flatMap((scenario) => scenario.items);
  const done = items.filter((item) => item.done).length;
  const pct = items.length ? Math.round((done / items.length) * 100) : 0;
  return { done, total: items.length, pct };
}

function scenarioScore(scenario) {
  const done = scenario.items.filter((item) => item.done).length;
  return done + '/' + scenario.items.length;
}

async function api(path, options) {
  const response = await fetch(path, options);
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || 'Request failed');
  return body;
}

function renderHousehold(data) {
  const members = data.household.members
    .map((member) => '<div class="member"><div><strong>' + member.name + '</strong><div class="muted">' + member.role + '</div></div><div class="muted">' + member.notes + '</div></div>')
    .join('');
  document.getElementById('household-panel').innerHTML =
    '<h2>' + data.household.name + '</h2>' +
    '<p class="muted">' + data.household.address + '</p>' +
    '<p><strong>Meeting point:</strong> ' + data.household.meetingPoint + '</p>' +
    '<p class="muted">' + data.household.notes + '</p>' +
    members;
}

function renderNav(data) {
  document.getElementById('scenario-nav').innerHTML =
    '<h2>Scenarios</h2>' +
    data.scenarios.map((scenario) => {
      const active = scenario.id === state.scenarioId ? ' active' : '';
      return '<button class="scenario-btn' + active + '" data-id="' + scenario.id + '"><strong>' + scenario.title + '</strong><div class="muted">' + scenarioScore(scenario) + ' ready</div></button>';
    }).join('');
}

function renderChecklist(data) {
  const scenario = data.scenarios.find((entry) => entry.id === state.scenarioId) || data.scenarios[0];
  state.scenarioId = scenario.id;
  const items = scenario.items.map((item) => {
    return '<div class="item' + (item.done ? ' done' : '') + '">' +
      '<label><input type="checkbox" data-id="' + item.id + '"' + (item.done ? ' checked' : '') + ' />' +
      '<span class="label">' + item.label + '</span></label>' +
      '<span class="muted">' + item.owner + '</span></div>';
  }).join('');
  const owners = data.household.members.map((member) => '<option>' + member.name + '</option>').join('');
  document.getElementById('checklist-panel').innerHTML =
    '<h2>' + scenario.title + '</h2>' +
    '<p class="muted">' + scenario.summary + '</p>' +
    items +
    '<form class="add" id="add-form">' +
    '<input name="label" placeholder="Add a household item" required />' +
    '<select name="owner">' + owners + '</select>' +
    '<button type="submit">Add item</button>' +
    '</form>';
}

function renderContacts(data) {
  document.getElementById('contacts-panel').innerHTML =
    '<h2>Emergency contacts</h2>' +
    data.contacts.map((contact) => '<div class="contact"><div><strong>' + contact.name + '</strong><div class="muted">' + contact.kind + '</div></div><div>' + contact.phone + '</div></div>').join('');
}

function renderScore(data) {
  const score = readiness(data);
  document.getElementById('score-value').textContent = score.pct + '%';
  document.getElementById('score-detail').textContent = score.done + ' of ' + score.total + ' items ready';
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
