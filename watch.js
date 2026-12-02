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
  const seekTestButton = document.getElementById('seek-test');
  let activeProvider = '';
  const placeholder = document.getElementById('player-placeholder');
  const note = document.getElementById('player-note');

  // Prueba experimental de comunicación con el iframe de MEGA.
  // No accede al contenido interno del iframe; solo envía mensajes postMessage.
  if (seekTestButton) {
    seekTestButton.addEventListener('click', () => {
      if (activeProvider !== 'mega' || !frame.contentWindow) {
        note.textContent = 'La prueba de salto solo está habilitada para capítulos alojados en MEGA.';
        return;
      }

      const targetSeconds = 84;
      const targetOrigin = 'https://mega.nz';
      let responseSeen = false;
      const onMessage = (event) => {
        if (event.source !== frame.contentWindow) return;
        responseSeen = true;
        let detail = '';
        try {
          detail = typeof event.data === 'string' ? event.data : JSON.stringify(event.data);
        } catch (_) {}
        note.textContent = 'MEGA respondió al mensaje. Respuesta: ' + String(detail).slice(0, 180);
        window.removeEventListener('message', onMessage);
      };
      window.addEventListener('message', onMessage);

      // Distintos formatos usados por APIs de reproductores embebidos.
      // Se prueban solo tras pulsar expresamente el botón.
      const messages = [
        { seek: targetSeconds },
        { method: 'setCurrentTime', value: targetSeconds },
        { method: 'seekTo', value: targetSeconds },
        { event: 'command', func: 'seekTo', args: [targetSeconds, true] },
        JSON.stringify({ seek: targetSeconds }),
        JSON.stringify({ method: 'setCurrentTime', value: targetSeconds }),
        JSON.stringify({ method: 'seekTo', value: targetSeconds })
      ];

      try {
        messages.forEach(message => frame.contentWindow.postMessage(message, targetOrigin));
      } catch (error) {
        note.textContent = 'El navegador no permitió enviar la instrucción: ' + error.message;
        window.removeEventListener('message', onMessage);
        return;
      }

      note.textContent = 'Se enviaron instrucciones de prueba para saltar a 01:24. Comprueba si el video avanzó. Si no avanzó, MEGA no está aceptando estos formatos de control. La ausencia de respuesta no demuestra por sí sola que no exista otra API.';
      window.setTimeout(() => {
        if (!responseSeen) window.removeEventListener('message', onMessage);
      }, 3000);
    });
  }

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
    if (seekTestButton) seekTestButton.hidden = true;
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
          activeProvider = 'mega';
          if (seekTestButton) seekTestButton.hidden = false;
          providerNote = 'Reproductor de MEGA. Prueba experimental: el botón intentará solicitar un salto a 01:24.';
        } else if ((host === 'drive.google.com' || host === 'www.drive.google.com') &&
                   /^\/file\/d\/[A-Za-z0-9_-]+\/preview\/?$/.test(url.pathname)) {
          activeProvider = 'drive';
          if (seekTestButton) seekTestButton.hidden = true;
          providerNote = 'Reproductor de Google Drive. El archivo debe tener permiso de acceso para quienes tengan el enlace.';
        } else if (host === 'fpgvjbo5k8c8rd.org' &&
                   /^\/(?:16t|d)\/[A-Za-z0-9_-]+\/?$/.test(url.pathname)) {
          activeProvider = 'porygon';
          if (seekTestButton) seekTestButton.hidden = true;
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
