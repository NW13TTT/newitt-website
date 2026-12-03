const endpoint = '/skyline-explorer/api/';
const get = (id) => document.getElementById(id);
const element = (tag, text, options = {}) => {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  for (const [name, value] of Object.entries(options)) node.setAttribute(name, value);
  return node;
};
async function api(path, data) {
  const response = await fetch(endpoint + path, data ? {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  } : undefined);
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Please try again.');
  return result;
}

const formatDate = (date) => new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'long', timeZone: 'UTC'
}).format(new Date(date));
const placeKey = (item) => item.location || item.id;

function setupMap(name, select) {
  if (!window.L) {
    get(name + '-map').textContent = 'Map unavailable. Use the location list below.';
    get(name + '-reset').disabled = true;
    return { update() {}, highlight() {} };
  }
  const map = L.map(name + '-map', { scrollWheelZoom: false, zoomAnimation: false, fadeAnimation: false })
    .setView(name === 'flight' ? [51.86, -2.37] : [54.8, -3.4], name === 'flight' ? 10 : 5);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
  }).addTo(map);
  const markers = new Map();
  const layer = L.layerGroup().addTo(map);
  const reset = () => {
    const coordinates = [...markers.values()].map(marker => marker.getLatLng());
    if (coordinates.length) map.fitBounds(coordinates, { padding: [38, 38], maxZoom: 11, animate: false });
  };
  get(name + '-reset').addEventListener('click', reset);

  function update(items, chooseLocation) {
    layer.clearLayers();
    markers.clear();
    const groups = new Map();
    for (const item of items) {
      if (!Number.isFinite(item.latitude) || !Number.isFinite(item.longitude)) continue;
      const key = placeKey(item);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(item);
    }
    for (const [key, group] of groups) {
      const [item] = group;
      const multiple = group.length > 1;
      const label = item.name + (multiple ? ', ' + group.length + ' flights' : '');
      const marker = L.marker([item.latitude, item.longitude], {
        icon: L.divIcon({
          className: 'sky-pin' + (name === 'flight' ? ' cinema-pin' : ''),
          html: multiple ? String(group.length) : name === 'flight' ? '▶' : String(markers.size + 1),
          iconSize: [42, 42], iconAnchor: [21, 21]
        }),
        title: label, alt: label, riseOnHover: true
      }).addTo(layer);
      marker.getElement().setAttribute('aria-label', label);
      marker.on('click', () => multiple ? chooseLocation(group, marker.getElement()) : select(item, marker.getElement()));
      markers.set(key, marker);
    }
    reset();
  }

  function highlight(item) {
    const key = item && placeKey(item);
    for (const [id, marker] of markers) marker.getElement().classList.toggle('is-selected', id === key);
    const marker = markers.get(key);
    if (!marker) return;
    if (name === 'flight') {
      const animate = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      map.setView(marker.getLatLng(), 14, { animate });
    } else if (!map.getBounds().contains(marker.getLatLng())) {
      map.panTo(marker.getLatLng(), { animate: false });
    }
  }

  return { update, highlight };
}

function setupArchive(name, items, details, initialId) {
  const list = get(name + '-list');
  const card = get(name + '-card');
  const buttons = new Map();
  const filter = name === 'flight' ? get('flight-collection') : null;
  let opener;
  let selected;

  function close(restoreFocus = true) {
    card.hidden = true;
    card.replaceChildren();
    selected = null;
    map.highlight(null);
    for (const button of buttons.values()) button.setAttribute('aria-pressed', 'false');
    if (restoreFocus && opener?.isConnected) opener.focus();
  }

  function show(item, control, parts) {
    opener = control || buttons.get(item.id);
    selected = item;
    map.highlight(item);
    for (const [id, button] of buttons) button.setAttribute('aria-pressed', String(id === item.id));
    const closeButton = element('button', 'Close', { type: 'button', class: 'close', 'aria-label': 'Close ' + item.name });
    closeButton.addEventListener('click', () => close());
    card.replaceChildren(closeButton, ...parts);
    card.hidden = false;
    card.focus();
  }

  function select(item, control) {
    if (filter?.value && filter.value !== item.date?.slice(0, 4)) {
      filter.value = '';
      refresh();
    }
    show(item, control, details(item, select));
  }

  function chooseLocation(group, control) {
    const [item] = group;
    const dates = element('div', '', { class: 'select-list' });
    for (const flight of group) {
      const button = element('button', formatDate(flight.date), { type: 'button' });
      button.addEventListener('click', () => select(flight, control));
      dates.append(button);
    }
    show(item, control, [
      element('p', 'Flight history', { class: 'eyebrow' }),
      element('h3', item.name, { id: 'flight-title' }),
      element('p', 'Choose a recording date.'), dates
    ]);
    for (const button of buttons.values()) button.setAttribute('aria-pressed', 'false');
  }

  const map = setupMap(name, select);
  function refresh() {
    const visible = filter?.value ? items.filter(item => item.date?.startsWith(filter.value + '-')) : items;
    close(false);
    buttons.clear();
    list.replaceChildren();
    for (const item of visible) {
      const button = element('button', '', { type: 'button', 'aria-pressed': 'false', 'aria-controls': card.id });
      button.append(element('span', item.name));
      if (item.date) button.append(element('time', formatDate(item.date), { datetime: item.date }));
      button.addEventListener('click', () => select(item, button));
      list.append(button);
      buttons.set(item.id, button);
    }
    map.update(visible, chooseLocation);
    get(name + '-status').textContent = name === 'flight'
      ? (visible.length ? `${visible.length} films · ${new Set(visible.map(placeKey)).size} locations` : 'No flights are available.')
      : (visible.length ? '' : 'There are no approved destinations yet. Suggest the first one below.');
  }
  if (filter) {
    const years = [...new Set(items.filter(item => item.date).map(item => item.date.slice(0, 4)))].sort();
    for (const year of years) filter.append(element('option', year + ' flight collection', { value: year }));
    filter.value = years.includes('2026') ? '2026' : years.at(-1) || '';
    filter.addEventListener('change', refresh);
  }
  refresh();
  card.addEventListener('keydown', event => {
    if (event.key === 'Escape' && selected) {
      event.preventDefault();
      close();
    }
  });
  const initialItem = items.find(item => item.id === initialId);
  if (initialItem) select(initialItem);
}

function flightDetails(flights) {
  return (item, select) => {
    const parts = [
      element('p', item.region, { class: 'eyebrow' }),
      element('h3', item.name, { id: 'flight-title' }),
      element('p', item.description)
    ];
    if (item.date) parts.splice(2, 0, element('p', '', { class: 'flight-date' }));
    if (item.date) parts[2].append(element('time', formatDate(item.date), { datetime: item.date }),
      document.createTextNode(item.quality ? ' · ' + item.quality : ''));
    if (item.film) {
      const video = element('video', '', { controls: '', playsinline: '', preload: 'none',
        src: item.film, 'aria-label': item.name + ' aerial footage' });
      if (item.photo) video.poster = item.photo;
      parts.push(video);
    } else if (item.photo) {
      parts.push(element('img', '', { src: item.photo, alt: item.name + ' from above', loading: 'lazy' }));
    }
    if (item.photo && !item.date) parts.push(element('a', 'View photograph', { href: item.photo }));
    if (item.youtube) {
      const watch = new URL(item.youtube);
      const id = watch.hostname === 'www.youtube.com' ? watch.searchParams.get('v') : null;
      if (!item.film && id && /^[\w-]{11}$/.test(id)) {
        const playerButton = element('button', 'Watch Film', { type: 'button', class: 'button primary player-trigger' });
        playerButton.addEventListener('click', () => {
          const start = Number.parseInt(watch.searchParams.get('t'), 10) || 0;
          const player = element('iframe', '', {
            src: 'https://www.youtube-nocookie.com/embed/' + id + '?start=' + start + '&playsinline=1',
            title: item.name + ' aerial film on YouTube', allowfullscreen: '', class: 'flight-player',
            allow: 'encrypted-media; picture-in-picture; fullscreen', referrerpolicy: 'strict-origin-when-cross-origin'
          });
          playerButton.replaceWith(player);
          player.focus();
        });
        parts.push(playerButton);
      }
      parts.push(element('a', 'Watch on YouTube', { href: item.youtube }));
    }
    if (item.soundtrack) parts.push(element('a', item.soundtrackTitle
      ? item.soundtrackTitle + ' · ' + item.soundtrackArtist
      : 'Explore NEWITT soundtracks', { href: item.soundtrack }));
    const sameLocation = flights.filter(other => other.id !== item.id && placeKey(other) === placeKey(item));
    const nearby = flights.filter(other => other.id !== item.id && !sameLocation.includes(other) &&
      Number.isFinite(other.latitude) && Math.hypot(other.latitude - item.latitude, (other.longitude - item.longitude) * .62) < .35);
    for (const [label, group] of [['Other recordings here', sameLocation], ['Nearby flights', nearby]]) {
      if (!group.length) continue;
      const menu = element('div', '', { class: 'select-list' });
      for (const other of group) {
        const title = other.name + (other.date ? ' · ' + formatDate(other.date) : '');
        const button = element('button', title, { type: 'button' });
        button.addEventListener('click', () => select(other));
        menu.append(button);
      }
      parts.push(element('h4', label), menu);
    }
    return parts;
  };
}

function destinationDetails(item) {
  const statusNames = { open: 'Voting open', closed: 'Voting closed', planned: 'Planned', filmed: 'Filmed', published: 'Published' };
  const count = element('p', item.votes + (item.votes === 1 ? ' vote' : ' votes'), { 'aria-live': 'polite' });
  const parts = [
    element('p', item.region + ' · ' + statusNames[item.status], { class: 'eyebrow' }),
    element('h3', item.name, { id: 'destination-title' }),
    element('p', item.description), count
  ];
  if (item.status === 'open') {
    const button = element('button', item.voted ? 'Vote recorded' : 'Vote for this destination', { type: 'button', class: 'button primary' });
    button.disabled = Boolean(item.voted);
    const feedback = element('p', '', { role: 'status', class: 'feedback' });
    button.addEventListener('click', async () => {
      button.disabled = true;
      feedback.textContent = 'Sending vote…';
      try {
        const result = await api('vote', { id: item.id });
        item.votes = result.votes;
        item.voted = true;
        count.textContent = item.votes + (item.votes === 1 ? ' vote' : ' votes');
        button.textContent = 'Vote recorded';
        feedback.textContent = 'Thank you. Your vote was recorded.';
      } catch (error) {
        feedback.textContent = error.message;
        button.disabled = false;
      }
    });
    parts.push(button, feedback);
  }
  return parts;
}

const form = get('suggestion');
form.addEventListener('submit', async event => {
  event.preventDefault();
  const submit = form.querySelector('button[type=submit]');
  submit.disabled = true;
  const feedback = get('suggestion-status');
  feedback.textContent = 'Sending suggestion…';
  try {
    await api('suggest', Object.fromEntries(new FormData(form)));
    form.reset();
    feedback.textContent = 'Thank you. Your suggestion is awaiting review.';
  } catch (error) {
    feedback.textContent = error.message;
  } finally {
    submit.disabled = false;
  }
});

async function start() {
  try {
    const { flights, destinations } = await api('explore');
    const flight = new URLSearchParams(location.search).get('flight');
    setupArchive('flight', flights, flightDetails(flights), flight);
    setupArchive('next', destinations, destinationDetails);
  } catch (error) {
    for (const name of ['flight', 'next']) {
      get(name + '-status').textContent = error.message;
      get(name + '-reset').disabled = true;
    }
  }
  const anchors = { flights: 'flights', next: 'next' };
  const section = anchors[location.pathname.split('/').filter(Boolean).at(-1)];
  if (section && !location.hash && get('flight-card').hidden) get(section).scrollIntoView();
}
start();
