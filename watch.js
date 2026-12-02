(() => {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');
  const seriesKey = window.dnxSeriesKey(params.get('serie') || 'super');
  const seriesInfo = window.DNX_SERIES[seriesKey];
  const backLink = document.querySelector('.back-link');
  if (backLink) backLink.href = seriesInfo.page;
  const brandSeries = document.querySelector('.watch-brand span');
  if (brandSeries) brandSeries.textContent = '· ' + seriesInfo.name.toUpperCase() + ' LATINO';

  const title = document.getElementById('episode-title');
  const number = document.getElementById('episode-number');
  const frame = document.getElementById('mega-player');
  const skipIntroButton = document.getElementById('skip-intro');
  let introButtonTimer = null;
  let introButtonActive = false;

  // Inicia la ventana al detectar que el usuario interactúa con el iframe.
  // Los proveedores externos no notifican directamente el evento "play";
  // el cambio de foco es la señal disponible desde la página contenedora.
  function showIntroButtonAfterPlaybackInteraction() {
    if (!skipIntroButton || introButtonActive) return;
    introButtonActive = true;
    if (introButtonTimer) window.clearTimeout(introButtonTimer);
    skipIntroButton.hidden = false;
    introButtonTimer = window.setTimeout(() => {
      skipIntroButton.hidden = true;
      introButtonActive = false;
    }, 20000);
  }

  // Al tocar/clicar dentro de un iframe externo, normalmente el foco pasa
  // al reproductor y la ventana DNX pierde el foco. No se usa el evento load:
  // el contador no comienza al abrir ni al cargar la página.
  window.addEventListener('blur', () => {
    window.setTimeout(() => {
      if (document.activeElement === frame) {
        showIntroButtonAfterPlaybackInteraction();
      }
    }, 150);
  });

  if (skipIntroButton) {
    skipIntroButton.addEventListener('click', () => {
      // Intento de salto al segundo 84. Si el proveedor permite acceso al
      // elemento de video, se ajusta currentTime. En iframes de otro dominio
      // el navegador puede bloquearlo; también se envían mensajes habituales
      // de búsqueda temporal a reproductores que implementen postMessage.
      let seekRequested = false;
      try {
        const doc = frame.contentDocument || frame.contentWindow.document;
        const video = doc && doc.querySelector('video');
        if (video) {
          video.currentTime = 84;
          if (typeof video.play === 'function') video.play().catch(() => {});
          seekRequested = true;
        }
      } catch (error) {
        // Acceso bloqueado por política de mismo origen: continuar con postMessage.
      }

      try {
        frame.contentWindow.postMessage({ type: 'seek', seconds: 84, currentTime: 84 }, '*');
        frame.contentWindow.postMessage({ event: 'command', func: 'seekTo', args: [84, true] }, '*');
        frame.contentWindow.postMessage({ method: 'setCurrentTime', value: 84 }, '*');
        seekRequested = true;
      } catch (error) {
        // El navegador/proveedor puede rechazar la comunicación.
      }

      skipIntroButton.hidden = true;
      if (introButtonTimer) window.clearTimeout(introButtonTimer);
      introButtonActive = false;
      note.textContent = 'Se solicitó avanzar al minuto 01:24. Si el reproductor externo no admite el control remoto, el salto puede no ejecutarse.';
    });
  }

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
    if (skipIntroButton) skipIntroButton.hidden = true;
    if (introButtonTimer) window.clearTimeout(introButtonTimer);
    introButtonActive = false;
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
        showError('Capítulo no encontrado');
        number.textContent = 'El identificador no existe en el catálogo.';
        return;
      }

      title.textContent = ep.titulo;
      navigation.hidden = false;
      if (currentIndex > 0) {
        const previous = orderedEpisodes[currentIndex - 1];
        previousButton.href = window.dnxSeriesUrl(seriesKey, previous.id);
        previousButton.textContent = '← Anterior';
        previousButton.setAttribute('aria-label', 'Capítulo anterior: ' + previous.numero);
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
        nextButton.setAttribute('aria-label', 'Capítulo siguiente: ' + next.numero);
        nextButton.classList.remove('is-disabled');
        nextButton.removeAttribute('aria-disabled');
      } else {
        nextButton.href = '#';
        nextButton.textContent = 'Siguiente →';
        nextButton.classList.add('is-disabled');
        nextButton.setAttribute('aria-disabled', 'true');
      }
      number.textContent = 'CAPÍTULO ' + String(ep.numero).padStart(3, '0');
      document.title = number.textContent + ' | ' + ep.titulo + ' | ' + seriesInfo.name + ' Latino by DNX';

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
        link.setAttribute('aria-label', 'Capítulo ' + String(item.numero).padStart(3, '0') + (isCurrent ? ', capítulo actual' : ''));
        if (isCurrent) link.setAttribute('aria-current', 'page');

        // La lista contextual muestra únicamente números, no miniaturas.
        const episodeNumber = document.createElement('span');
        episodeNumber.className = 'episode-mini-number';
        episodeNumber.textContent = String(item.numero).padStart(3, '0');
        link.appendChild(episodeNumber);
        strip.appendChild(link);
      });
      stripSection.hidden = false;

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
        } else {
          throw new Error('El enlace no corresponde a un formato de inserción admitido de MEGA, Google Drive o PorygonSubs.');
        }

        // PorygonSubs necesita libertad de navegación para completar sus
        // redirecciones internas. No aplicar sandbox a este proveedor.
        // Las restricciones generales del navegador siguen vigentes.
        frame.removeAttribute('sandbox');
        frame.removeAttribute('referrerpolicy');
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
      showError('No se pudo cargar el capítulo', 'Comprueba que capitulos.json esté publicado en la raíz del repositorio.');
    });
})();
