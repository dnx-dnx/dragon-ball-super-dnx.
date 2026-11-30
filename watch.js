(() => {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');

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

  fetch('capitulos.json')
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
        previousButton.href = 'ver.html?id=' + encodeURIComponent(previous.id);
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
        nextButton.href = 'ver.html?id=' + encodeURIComponent(next.id);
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
      document.title = number.textContent + ' | ' + ep.titulo + ' | Dragon Ball Super Latino by DNX';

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
        link.href = 'ver.html?id=' + encodeURIComponent(item.id);
        link.setAttribute('aria-label', 'Capítulo ' + String(item.numero).padStart(3, '0') + (isCurrent ? ', capítulo actual' : ''));
        if (isCurrent) link.setAttribute('aria-current', 'page');

        const imageWrap = document.createElement('span');
        imageWrap.className = 'episode-mini-image';
        const image = document.createElement('img');
        image.alt = '';
        image.loading = 'lazy';
        image.decoding = 'async';
        if (item.thumbnail) {
          image.src = item.thumbnail;
          image.addEventListener('error', () => {
            image.remove();
            imageWrap.classList.add('thumbnail-missing');
          }, { once: true });
        } else {
          imageWrap.classList.add('thumbnail-missing');
        }
        imageWrap.appendChild(image);

        const episodeNumber = document.createElement('span');
        episodeNumber.className = 'episode-mini-number';
        episodeNumber.textContent = String(item.numero).padStart(3, '0');
        link.append(imageWrap, episodeNumber);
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
