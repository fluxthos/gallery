/* Fake library data. Imagery is placeholder photography from picsum.photos —
   swap for real product imagery when available. */
(function(){
const seed = n => 'https://picsum.photos/seed/lumina-' + n + '/900/900';
const SOURCES = ['device', 'onedrive', 'gdrive', 'device', 'onedrive'];
const PLACES = ['Lisbon, Portugal', 'Alentejo', 'Porto', 'Home', 'Serra da Estrela'];
const MONTHS = [
  { label: 'July 2026', count: 18 },
  { label: 'June 2026', count: 18 },
  { label: 'May 2026', count: 12 }
];
let id = 0;
const PHOTOS = MONTHS.flatMap((m, mi) => Array.from({ length: m.count }, (_, i) => {
  id += 1;
  return {
    id: id,
    src: seed(id),
    month: m.label,
    day: (i % 27) + 1,
    date: ((i % 27) + 1) + ' ' + m.label,
    place: PLACES[id % PLACES.length],
    source: SOURCES[id % SOURCES.length],
    raw: id % 9 === 0,
    heic: id % 7 === 0,
    video: id % 11 === 0,
    duration: '0:' + (12 + (id % 40)),
    favorite: id % 6 === 0,
    exif: { camera: id % 3 ? 'Pixel 9 Pro' : 'Fujifilm X-T5', lens: id % 3 ? '24 mm' : '35 mm f/1.4',
      aperture: id % 3 ? 'f/1.7' : 'f/2.0', shutter: '1/' + (125 + (id % 5) * 125) + 's', iso: 'ISO ' + (100 * (1 + id % 4)),
      size: (2.4 + (id % 9) / 10).toFixed(1) + ' MB', dim: '4032 × 3024' }
  };
}));
const ALBUMS = [
  { title: 'Summer in Lisbon', count: 128, cover: seed(3), chip: 'OneDrive' },
  { title: 'Ana & Mira', count: 412, cover: seed(9), chip: null },
  { title: 'Serra da Estrela', count: 64, cover: seed(14), chip: 'Google Drive' },
  { title: 'Screenshots', count: 4210, cover: seed(21), chip: 'Local' },
  { title: 'Film scans', count: 96, cover: seed(27), chip: 'Dropbox' },
  { title: 'Favourites', count: 318, cover: seed(33), chip: null }
];
window.LM_DATA = { PHOTOS: PHOTOS, ALBUMS: ALBUMS, MONTHS: MONTHS };
})();
