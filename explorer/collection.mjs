export const tracks = {
  neon: { title: 'Neon Aetherway', artist: 'NEWITT MEDIA', url: 'https://soundcloud.com/ian-newitt/neon-aetherway' },
  aether: { title: 'Aethermeadow Extended', artist: 'NEWITT MEDIA', url: 'https://soundcloud.com/ian-newitt/aethermeadow' }
};

export const playlist = 'https://www.youtube.com/playlist?list=PLSl8FJo7vfQE';
const photo = (id) => '/skyline-explorer/media/2026/' + id + '.webp';
const youtube = (id) => 'https://www.youtube.com/watch?v=' + id;

export const compilation = {
  id: 'highlights', name: '2026 From Above | Cinematic Highlights',
  youtube: youtube('mNwFt0rr6Vs'), photo: photo('highlights'), track: 'aether',
  description: 'Four flights in one cinematic cut, from the fields around Brockworth to the rooftops of Wotton-under-Edge and the countryside at Lea.',
  quality: 'UHD · mixed native 4K and 1080p footage'
};

// Rounded positions from DJI footage describe filming areas, not launch points.
const locations = {
  brockworth: ['Brockworth & Coopers Edge', 'Gloucestershire', 51.839, -2.183],
  ross: ['Ross-on-Wye', 'Herefordshire', 51.915, -2.589],
  highnam: ['Highnam Playing Field', 'Gloucestershire', 51.881, -2.289],
  gloucester: ['Gloucester Prison', 'Gloucestershire', 51.865, -2.252],
  ancient: ['Ancient Ram Inn', 'Wotton-under-Edge, Gloucestershire', 51.638, -2.348],
  green: ['Green Acres, Lea', 'Herefordshire', 51.894, -2.493]
};

function flight(id, location, date, video, track, native, description) {
  const [name, region, latitude, longitude] = locations[location];
  return {
    id, location, date, name, region, latitude, longitude, description, track,
    quality: native ? 'Native 4K' : 'UHD · upscaled from DJI 1080p',
    photo: photo(id), youtube: youtube(video), soundtrack: tracks[track].url,
    soundtrackTitle: tracks[track].title, soundtrackArtist: tracks[track].artist
  };
}

export const cinematicFlights = [
  flight('brockworth-winter', 'brockworth', '2026-02-22', 'azgrkPZ-Kcs', 'neon', true, 'A winter session with a rolling aerial reveal of Coopers Edge and the hills beyond.'),
  flight('ross-on-wye', 'ross', '2026-06-28', 'LPISW2MXgX4', 'aether', true, 'Follow the River Wye past the town, St Mary’s spire and the wooded hills.'),
  flight('highnam-playing-field', 'highnam', '2026-07-01', 'X6GQjP4W9e4', 'neon', false, 'An FPV flight skims the playing field beside Lassington Wood before opening onto the countryside.'),
  flight('brockworth', 'brockworth', '2026-07-19', '3Bk-HNnxr_M', 'neon', true, 'An evening flight from the Cotswold escarpment to low passes along the edge of the neighbourhood.'),
  flight('gloucester-prison', 'gloucester', '2026-08-14', 'wNcZzL-EnBo', 'neon', true, 'A descending aerial study of the former prison’s courtyards and rooflines.'),
  flight('ancient-ram-inn', 'ancient', '2026-09-16', '9I_kDHzyIuk', 'aether', true, 'Aerial views of Wotton-under-Edge descend to reveal the inn and courtyard.'),
  flight('green-acres', 'green', '2026-11-01', 'mKu2lSHgamo', 'aether', false, 'A November FPV flight crosses the glamping site, fields and treetops around Lea.')
].sort((a, b) => a.date.localeCompare(b.date));

export function displayDate(date) {
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(date));
}
