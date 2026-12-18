(() => {
 'use strict';
 const catalogUrl='catalogos/dragon-ball-z.json';
 const seasonSelect=document.getElementById('seasonSelect');
 const episodeGrid=document.getElementById('episodeGrid');
 const player=document.getElementById('dbzPlayer');
 const currentLabel=document.getElementById('currentEpisode');
 const previousButton=document.getElementById('previousEpisode');
 const nextButton=document.getElementById('nextEpisode');
 const heading=document.getElementById('episodesHeading');
 const count=document.getElementById('episodeCount');
 const note=document.getElementById('playerNote');
 let episodes=[],seasons=new Map(),activeSeason=1,currentEpisodeId=null;
 const params=new URLSearchParams(location.search);
 const requestedSeason=Number(params.get('temporada'))||1;
 const requestedEpisode=Number(params.get('episodio'))||1;
 const bySeason=(season)=>seasons.get(Number(season))||[];
 function updateUrl(){
  const url=new URL(location.href);
  url.searchParams.set('temporada',String(activeSeason));
  const ep=episodes.find(item=>item.id===currentEpisodeId);
  if(ep)url.searchParams.set('episodio',String(ep.episodio));
  history.replaceState({},'',url);
 }
 function selectEpisode(ep,scrollPlayer=false){
  if(!ep)return;
  currentEpisodeId=ep.id;
  activeSeason=Number(ep.temporada);
  seasonSelect.value=String(activeSeason);
  player.src=ep.embedUrl;
  currentLabel.textContent='T'+String(ep.temporada).padStart(2,'0')+' · E'+String(ep.episodio).padStart(2,'0')+' — Episodio '+ep.episodio;
  previousButton.disabled=ep.episodio===1;
  const list=bySeason(activeSeason);
  nextButton.disabled=ep.episodio===list.length;
  episodeGrid.querySelectorAll('.dbz-episode').forEach(button=>{
   const active=button.dataset.id===ep.id;
   button.classList.toggle('active',active);
   if(active)button.setAttribute('aria-current','true');else button.removeAttribute('aria-current');
  });
  updateUrl();
  if(scrollPlayer)document.querySelector('.dbz-video').scrollIntoView({behavior:'smooth',block:'center'});
 }
 function renderSeason(season,preferredEpisode=1){
  activeSeason=Number(season);
  const list=bySeason(activeSeason);
  heading.textContent='EPISODIOS · TEMPORADA '+activeSeason;
  count.textContent=list.length+' episodios';
  episodeGrid.replaceChildren();
  const frag=document.createDocumentFragment();
  list.forEach(ep=>{
   const button=document.createElement('button');
   button.type='button';button.className='dbz-episode';button.dataset.id=ep.id;
   const img=document.createElement('img');img.src=ep.thumbnail;img.alt='Dragon Ball Z temporada '+activeSeason+', episodio '+ep.episodio;img.loading='lazy';img.decoding='async';
   const strong=document.createElement('strong');strong.textContent='EPISODIO '+String(ep.episodio).padStart(2,'0');
   const small=document.createElement('small');small.textContent='Dragon Ball Z · T'+activeSeason+' · E'+ep.episodio;
   button.append(img,strong,small);
   button.addEventListener('click',()=>selectEpisode(ep,true));
   frag.append(button);
  });
  episodeGrid.append(frag);
  const target=list.find(ep=>ep.episodio===Number(preferredEpisode))||list[0];
  selectEpisode(target,false);
 }
 function moveEpisode(direction){
  const list=bySeason(activeSeason);
  const index=list.findIndex(ep=>ep.id===currentEpisodeId);
  const target=list[index+direction];
  if(target)selectEpisode(target,true);
 }
 previousButton.addEventListener('click',()=>moveEpisode(-1));
 nextButton.addEventListener('click',()=>moveEpisode(1));
 seasonSelect.addEventListener('change',()=>renderSeason(Number(seasonSelect.value),1));
 fetch(catalogUrl,{cache:'no-cache'})
  .then(response=>{if(!response.ok)throw new Error('HTTP '+response.status);return response.json();})
  .then(data=>{
   episodes=Array.isArray(data.capitulos)?data.capitulos:[];
   episodes.forEach(ep=>{const season=Number(ep.temporada)||1;if(!seasons.has(season))seasons.set(season,[]);seasons.get(season).push(ep);});
   [...seasons.keys()].sort((a,b)=>a-b).forEach(season=>{
    const option=document.createElement('option');option.value=String(season);option.textContent='Temporada '+season;seasonSelect.append(option);
   });
   if(!episodes.length)throw new Error('El catálogo no contiene episodios.');
   const startSeason=seasons.has(requestedSeason)?requestedSeason:1;
   const startEpisode=requestedSeason===startSeason?requestedEpisode:1;
   renderSeason(startSeason,startEpisode);
   note.textContent='Reproductor integrado de CineFlix · '+episodes.length+' episodios disponibles. La reproducción depende del servicio de origen.';
  })
  .catch(error=>{
   episodeGrid.innerHTML='';const message=document.createElement('p');message.className='dbz-empty';message.textContent='No se pudo cargar el catálogo de Dragon Ball Z. Recarga la página para intentarlo de nuevo.';episodeGrid.append(message);
   currentLabel.textContent='Catálogo no disponible';note.textContent=error.message;
  });
})();