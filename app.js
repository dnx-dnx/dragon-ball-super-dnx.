let allEpisodes = [];
const list = document.getElementById('episodes');
const search = document.getElementById('search');
const seriesKey = window.dnxSeriesKey(document.body.dataset.series || 'super');
const seriesInfo = window.DNX_SERIES[seriesKey];
const empty = document.getElementById('empty');
const count = document.getElementById('count');
const heading = document.querySelector('.section-heading h1');
const eyebrow = document.querySelector('.section-heading .eyebrow');
if (heading) heading.textContent = seriesInfo.name.toLocaleUpperCase('es');
if (eyebrow) eyebrow.textContent = 'BIBLIOTECA DNX · ' + seriesInfo.shortName;
document.title = seriesInfo.name + ' | Catálogo DNX';

fetch(seriesInfo.catalog)
  .then(response => {
    if (!response.ok) throw new Error('No se pudo cargar el catálogo');
    return response.json();
  })
  .then(data => {
    allEpisodes = Array.isArray(data.capitulos) ? data.capitulos : [];
    render(allEpisodes, true);
  })
  .catch(() => {
    list.innerHTML = '<p class="empty">No se pudo cargar el catálogo. Comprueba que los archivos de esta serie estén publicados.</p>';
    count.textContent = 'Catálogo no disponible';
    empty.hidden = true;
  });

function normalizeText(value) {
  return String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es').trim();
}

function render(items, initial = false) {
  list.innerHTML = '';
  count.textContent = items.length + (seriesKey === 'peliculas'
    ? (items.length === 1 ? ' película' : ' películas')
    : (items.length === 1 ? ' capítulo' : ' capítulos'));
  if (!items.length) {
    empty.hidden = false;
    empty.textContent = initial
      ? (seriesKey === 'peliculas'
          ? 'Todavía no hay películas en este catálogo. Se agregarán cuando estén disponibles.'
          : 'Este catálogo todavía no tiene capítulos. Los episodios se agregarán aquí cuando estén disponibles.')
      : (seriesKey === 'peliculas'
          ? 'No hay películas que coincidan. Revisa la búsqueda.'
          : 'No hay capítulos que coincidan. Revisa la búsqueda.');
    return;
  }
  empty.hidden = true;
  items.forEach(ep => {
    const link = document.createElement('a');
    link.className = 'episode-card';
    link.href = window.dnxSeriesUrl(seriesKey, ep.id);
    link.setAttribute('aria-label', 'Abrir ' + (seriesKey === 'peliculas' ? 'película ' : 'capítulo ') + String(ep.numero ?? ep.id).padStart(3, '0') + ': ' + (ep.titulo ?? ''));
    const imageWrap = document.createElement('span');
    imageWrap.className = 'episode-thumb-wrap';
    const image = document.createElement('img');
    image.className = 'episode-thumb';
    image.src = ep.thumbnail || '';
    image.alt = (seriesKey === 'peliculas' ? 'Cartel de película ' : 'Escena del capítulo ') + String(ep.numero ?? ep.id).padStart(3, '0');
    image.loading = 'lazy';
    image.decoding = 'async';
    image.onerror = () => { imageWrap.classList.add('thumbnail-missing'); image.remove(); };
    imageWrap.appendChild(image);
    const number = document.createElement('span');
    number.className = 'episode-number';
    number.textContent = String(ep.numero ?? ep.id).padStart(3, '0');
    const details = document.createElement('span');
    details.className = 'episode-details';
    const title = document.createElement('strong');
    title.textContent = ep.titulo ?? '';
    const subtitle = document.createElement('small');
    subtitle.textContent = seriesKey === 'peliculas' ? 'Reproducir película' : 'Abrir reproductor';
    details.append(title, subtitle);
    const arrow = document.createElement('span');
    arrow.className = 'episode-arrow';
    arrow.textContent = '↗';
    link.append(imageWrap, number, details, arrow);
    list.appendChild(link);
  });
}

search.addEventListener('input', () => {
  const query = search.value.trim();
  if (!query) return render(allEpisodes);
  if (/^\d+$/.test(query)) {
    const episodeNumber = Number(query);
    return render(allEpisodes.filter(ep => Number(ep.numero) === episodeNumber));
  }
  const normalizedQuery = normalizeText(query);
  render(allEpisodes.filter(ep => normalizeText(ep.titulo).includes(normalizedQuery)));
});
