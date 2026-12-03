import { cinematicFlights, compilation, displayDate, playlist, tracks } from './collection.mjs';

const escape = (value) => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);
const image = (film) => `<img src="${film.photo}" alt="" loading="lazy" decoding="async" width="768" height="432">`;
const watch = (film) => `<a class="cinema-watch" href="${film.youtube}" data-film="${escape(film.name)}">Watch Film</a>`;

const laterYears = [...new Set(cinematicFlights.map(film => film.date.slice(0, 4)))]
  .filter(year => year !== '2026').sort();

const flightCard = (film) => `<article class="cinema-card">
          <a href="/skyline-explorer/flights?flight=${film.id}#flights" aria-label="Explore ${escape(film.name)} on ${displayDate(film.date)}">${image(film)}</a>
          <div class="cinema-card-copy">
            <p class="cinema-meta"><time datetime="${film.date}">${displayDate(film.date)}</time> · ${escape(film.quality)}</p>
            <h3>${escape(film.name)}</h3><p>${escape(film.description)}</p>
            <p class="cinema-track"><a href="${film.soundtrack}">${escape(film.soundtrackTitle)} · NEWITT MEDIA</a></p>
            <div class="cinema-actions">${watch(film)}<a href="/skyline-explorer/flights?flight=${film.id}#flights">On the map</a></div>
          </div>
        </article>`;

function flightGrid(year) {
  const cards = cinematicFlights.filter(film => film.date.startsWith(year + '-')).map(flightCard);
  return `<div class="cinema-grid">${cards.join('\n')}</div>`;
}

export function showcase() {
  return `<section class="flight-showcase cinema" id="explore-flights" aria-labelledby="flight-showcase-title">
    <div class="flight-showcase-inner">
      <p class="flight-showcase-eyebrow">NEWITT Skyline Media</p>
      <h2 id="flight-showcase-title">FROM ABOVE <span>— THE 2026 CINEMATIC COLLECTION</span></h2>
      <article class="cinema-feature">
        ${image(compilation)}
        <div class="cinema-feature-copy">
          <h3>${escape(compilation.name)}</h3>
          <p>${escape(compilation.description)}</p><p class="cinema-meta">${compilation.quality}</p>
          <div class="cinema-actions">${watch(compilation)}<a href="${playlist}">Full YouTube playlist</a></div>
        </div>
      </article>
      <div class="flight-showcase-actions">
        <a class="flight-showcase-map" href="/skyline-explorer/flights">Explore the Full Flight Map</a>
        <a class="flight-showcase-next" href="/skyline-explorer/next">Where Shall We Fly Next?</a>
      </div>
      ${flightGrid('2026')}${laterYears.map(year => `
      <h3>${year} flights</h3>
      ${flightGrid(year)}`).join('')}
      <section class="cinema-scores" aria-labelledby="cinema-scores-title">
        <h3 id="cinema-scores-title">Original soundtracks</h3>
        <div class="cinema-actions">${Object.values(tracks).map(track => `<a href="${track.url}">${track.title} · ${track.artist}</a>`).join('')}
        <a href="https://soundcloud.com/ian-newitt/sets/beyond-the-skyline">Beyond The Skyline on SoundCloud</a></div>
      </section>
      <dialog class="cinema-dialog" aria-labelledby="cinema-player-title">
        <div><h3 id="cinema-player-title"></h3><form method="dialog"><button>Close player</button></form></div>
        <div class="cinema-player-slot"></div><a class="cinema-youtube" href="#">Watch on YouTube</a>
      </dialog>
    </div>
  </section>`;
}
