(() => {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');
  const seriesKey = window.dnxSeriesKey(params.get('serie') || 'super');
  const seriesInfo = window.DNX_SERIES[seriesKey];
  const isMovieCatalog = seriesKey === 'peliculas';
  const itemLabel = isMovieCatalog ? 'PELÍCULA' : 'CAPÍTULO';
  const itemPlural = isMovieCatalog ? 'PELÍCULAS' : 'CAPÍTULOS';
  const backLink = document.querySelector('.back-link');
  if (backLink) backLink.href = seriesInfo.page;
  const brandSeries = document.querySelector('.watch-brand span');
  if (brandSeries) brandSeries.textContent = '· ' + seriesInfo.name.toUpperCase();

  const title = document.getElementById('episode-title');
  const number = document.getElementById('episode-number');
  const frame = document.getElementById('mega-player');
  const placeholder = document.getElementById('player-placeholder');
  const note = document.getElementById('player-note');
  const navigation = document.getElementById('episode-navigation');
  const previousButton = document.getElementById('previous-episode');
  const nextButton = document.getElementById('next-episode');
  const stripSection = document.getElementById('episode-strip-section');
  const strip = document.getElementById('episode-strip');

  function showError(message, detail = '') {
    title.textContent = message;
    placeholder.hidden = false;
    placeholder.innerHTML = '<div class="empty-player"></div>';
    placeholder.querySelector('.empty-player').textContent =
      detail || 'Vuelve al catálogo y selecciona un capítulo disponible.';
    frame.hidden = true;
    frame.removeAttribute('src');
  }

  fetch(seriesInfo.catalog)
    .then(response => {
      if (!response.ok) throw new Error('No se pudo cargar capitulos.json');
      return response.json();
    })
    .then(data => {
      const episodes = Array.isArray(data.capitulos) ? data.capitulos : [];
      const orderedEpisodes = [...episodes].sort((a, b) => Number(a.numero) - Number(b.numero));
      const currentIndex = orderedEpisodes.findIndex(item => String(item.id) === String(id));
      const ep = currentIndex >= 0 ? orderedEpisodes[currentIndex] : null;

      if (!ep) {
        showError(isMovieCatalog ? 'Película no encontrada' : 'Capítulo no encontrado');
        number.textContent = isMovieCatalog ? 'El identificador no existe en el catálogo de películas.' : 'El identificador no existe en el catálogo.';
        return;
      }

      title.textContent = ep.titulo;
      navigation.hidden = false;
      if (currentIndex > 0) {
        const previous = orderedEpisodes[currentIndex - 1];
        previousButton.href = window.dnxSeriesUrl(seriesKey, previous.id);
        previousButton.textContent = '← Anterior';
        previousButton.setAttribute('aria-label', (isMovieCatalog ? 'Película anterior: ' : 'Capítulo anterior: ') + previous.numero);
        previousButton.classList.remove('is-disabled');
        previousButton.removeAttribute('aria-disabled');
      } else {
        previousButton.href = '#';
        previousButton.textContent = '← Anterior';
        previousButton.classList.add('is-disabled');
        previousButton.setAttribute('aria-disabled', 'true');
      }
      if (currentIndex < orderedEpisodes.length - 1) {
        const next = orderedEpisodes[currentIndex + 1];
        nextButton.href = window.dnxSeriesUrl(seriesKey, next.id);
        nextButton.textContent = 'Siguiente →';
        nextButton.setAttribute('aria-label', (isMovieCatalog ? 'Película siguiente: ' : 'Capítulo siguiente: ') + next.numero);
        nextButton.classList.remove('is-disabled');
        nextButton.removeAttribute('aria-disabled');
      } else {
        nextButton.href = '#';
        nextButton.textContent = 'Siguiente →';
        nextButton.classList.add('is-disabled');
        nextButton.setAttribute('aria-disabled', 'true');
      }
      number.textContent = itemLabel + ' ' + String(ep.numero).padStart(3, '0');
      document.title = number.textContent + ' | ' + ep.titulo + ' | DNX';

      // Ventana móvil de 20 episodios: 9 anteriores + actual + 10 siguientes.
      // En los extremos se muestran únicamente los episodios disponibles.
      const windowStart = Math.max(0, currentIndex - 9);
      const windowEnd = Math.min(orderedEpisodes.length, currentIndex + 11);
      const visibleEpisodes = orderedEpisodes.slice(windowStart, windowEnd);
      strip.replaceChildren();
      visibleEpisodes.forEach(item => {
        const link = document.createElement('a');
        const isCurrent = String(item.id) === String(ep.id);
        link.className = 'episode-mini' + (isCurrent ? ' is-current' : '');
        link.href = window.dnxSeriesUrl(seriesKey, item.id);
        link.setAttribute('aria-label', (isMovieCatalog ? 'Película ' : 'Capítulo ') + String(item.numero).padStart(3, '0') + (isCurrent ? (isMovieCatalog ? ', película actual' : ', capítulo actual') : ''));
        if (isCurrent) link.setAttribute('aria-current', 'page');

        // La lista contextual muestra únicamente números, no miniaturas.
        const episodeNumber = document.createElement('span');
        episodeNumber.className = 'episode-mini-number';
        episodeNumber.textContent = String(item.numero).padStart(3, '0');
        link.appendChild(episodeNumber);
        strip.appendChild(link);
      });
      stripSection.hidden = false;
      const stripTitle = stripSection.querySelector('.episode-strip-title');
      const stripHint = stripSection.querySelector('.episode-strip-hint');
      if (stripTitle) stripTitle.textContent = 'EXPLORAR ' + itemPlural;
      if (stripHint) stripHint.textContent = isMovieCatalog
        ? 'Selecciona una película para reproducirla.'
        : 'Selecciona el número de un capítulo para abrirlo.';

      if (!ep.embedUrl) {
        showError('Reproductor no configurado', 'Este capítulo todavía no tiene un enlace de reproducción.');
        return;
      }

      try {
        const url = new URL(ep.embedUrl);
        const host = url.hostname.toLowerCase();
        let providerNote = '';

        if ((host === 'mega.nz' || host === 'www.mega.nz') &&
            url.pathname.startsWith('/embed/')) {
          providerNote = 'Reproductor de MEGA. Si solicita una acción, sigue las indicaciones del proveedor.';
        } else if ((host === 'drive.google.com' || host === 'www.drive.google.com') &&
                   /^\/file\/d\/[A-Za-z0-9_-]+\/preview\/?$/.test(url.pathname)) {
          providerNote = 'Reproductor de Google Drive. El archivo debe tener permiso de acceso para quienes tengan el enlace.';
        } else if (host === 'fpgvjbo5k8c8rd.org' &&
                   /^\/(?:16t|d)\/[A-Za-z0-9_-]+\/?$/.test(url.pathname)) {
          providerNote = 'Reproductor externo de PorygonSubs. La reproducción depende de que el servidor permita la inserción en otros sitios.';
        } else if (host === 'cineflix.click' &&
                   /^(?:\/embed\/tv\/(?:62715|312359)\/1\/\d+\/?|\/embed\/tv\/12971\/\d+\/\d+\/?)$/.test(url.pathname)) {
          providerNote = 'Reproductor de CineFlix · Dragon Ball. Audio preferido: español latino, si está disponible.';
        } else if ((host === 'www.youtube.com' || host === 'youtube.com') &&
                   /^\/embed\/[A-Za-z0-9_-]{11}\/?$/.test(url.pathname)) {
          providerNote = 'Reproductor de YouTube. La reproducción depende de que el propietario del video permita la inserción.';
        } else {
          throw new Error('El enlace no corresponde a un formato de inserción admitido de MEGA, Google Drive, PorygonSubs o YouTube.');
        }

        // PorygonSubs necesita libertad de navegación para completar sus
        // redirecciones internas. No aplicar sandbox a este proveedor.
        // Las restricciones generales del navegador siguen vigentes.
        frame.removeAttribute('sandbox');
        frame.removeAttribute('referrerpolicy');
        frame.setAttribute('allow', 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen');
        frame.src = url.href;
        frame.hidden = false;
        placeholder.hidden = true;
        note.textContent = providerNote;
      } catch (error) {
        showError('Enlace de reproducción no válido', error.message);
        note.textContent = '';
      }
    })
    .catch(() => {
      showError(isMovieCatalog ? 'No se pudo cargar la película' : 'No se pudo cargar el capítulo', 'Comprueba que el catálogo correspondiente esté publicado dentro de la carpeta catalogos.');
    });
})();
