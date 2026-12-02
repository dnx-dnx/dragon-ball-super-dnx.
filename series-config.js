/* Configuración central de series DNX. Cada serie mantiene su catálogo independiente. */
window.DNX_SERIES = {
  super: { name: 'Dragon Ball Super', shortName: 'SUPER', catalog: 'catalogos/super.json', page: 'capitulos.html' },
  super2: { name: 'Dragon Ball Super 2', shortName: 'SUPER 2', catalog: 'catalogos/super-2.json', page: 'super-2.html' },
  daima: { name: 'Dragon Ball Daima', shortName: 'DAIMA', catalog: 'catalogos/daima.json', page: 'daima.html' },
  heroes: { name: 'Súper Dragon Ball Heroes', shortName: 'HEROES', catalog: 'catalogos/heroes.json', page: 'heroes.html' },
  beerus: { name: 'Dragon Ball Beerus', shortName: 'BEERUS', catalog: 'catalogos/beerus.json', page: 'beerus.html' },
  dragonball: { name: 'Dragon Ball', shortName: 'DRAGON BALL', catalog: 'catalogos/dragon-ball.json', page: 'dragon-ball.html' },
  dragonballz: { name: 'Dragon Ball Z', shortName: 'DRAGON BALL Z', catalog: 'catalogos/dragon-ball-z.json', page: 'dragon-ball-z.html' },
  peliculas: { name: 'Películas Dragon Ball', shortName: 'PELÍCULAS', catalog: 'catalogos/peliculas.json', page: 'peliculas.html' }
};
window.dnxSeriesKey = function(value) {
  return Object.prototype.hasOwnProperty.call(window.DNX_SERIES, value) ? value : 'super';
};
window.dnxSeriesUrl = function(key, episodeId) {
  const safeKey = window.dnxSeriesKey(key);
  const params = new URLSearchParams();
  if (safeKey !== 'super') params.set('serie', safeKey);
  params.set('id', String(episodeId));
  return 'ver.html?' + params.toString();
};
