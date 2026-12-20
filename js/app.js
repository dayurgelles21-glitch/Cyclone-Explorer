document.addEventListener("DOMContentLoaded",()=>{
  initializeMap();
  document.getElementById("worldView").addEventListener("click",showWorldView);
  document.getElementById("searchButton").addEventListener("click",runSearch);
  document.getElementById("search").addEventListener("keydown",e=>{if(e.key==="Enter")runSearch()});
  updateSelectedCount(0);
});
function updateSelectedCount(count){document.getElementById("selectedCount").textContent=`${count} ${count===1?"seleccionada":"seleccionadas"}`}
function escHTML(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
async function runSearch(){
  const term=document.getElementById("search").value.trim(),year=document.getElementById("year").value.trim(),basin=document.getElementById("basin").value;
  const status=document.getElementById("searchStatus"),results=document.getElementById("results");
  if(!term&&!year&&!basin){status.textContent="Escribe un nombre, un año o selecciona una cuenca.";return}
  status.textContent="Consultando IBTrACS de NOAA…";results.innerHTML="";
  try{
    const storms=await searchIBTrACS({term,year,basin});
    status.textContent=`${storms.length} ciclón(es) encontrado(s) con registros de posición USA.`;
    if(!storms.length){results.textContent="No se encontraron resultados. Prueba otro nombre, año o cuenca.";return}
    results.innerHTML=storms.slice(0,100).map((s,i)=>`<div class="result-item"><div><strong>${escHTML(s.name)}</strong><div class="result-meta">${escHTML(s.season)} · ${escHTML(s.basin)} · ${s.points.length} posiciones USA</div></div><button type="button" data-index="${i}">Añadir al mapa</button></div>`).join("");
    [...results.querySelectorAll("button")].forEach(b=>b.addEventListener("click",()=>selectStorm(storms[Number(b.dataset.index)])));
  }catch(e){status.textContent="No se pudo consultar NOAA: "+e.message+". Comprueba tu conexión e inténtalo de nuevo."}
}
function selectStorm(storm){
  if(!storm.points.length){alert("Este ciclón no tiene posiciones USA_LAT/USA_LON disponibles.");return}
  const color=addTrackToMap(storm);
  const list=document.getElementById("trajectoryList"),empty=document.getElementById("emptyState");
  empty.style.display="none";
  let item=document.getElementById("track-"+CSS.escape(storm.sid));
  if(item){return}
  item=document.createElement("div");item.className="track-item";item.id="track-"+storm.sid;
  const last=storm.points[storm.points.length-1];
  item.innerHTML=`<div><strong><span class="track-color" style="background:${color}"></span>${escHTML(storm.name)}</strong><div class="result-meta">${escHTML(storm.season)} · ${escHTML(storm.basin)} · ${storm.points.length} posiciones USA<br>Último registro: ${escHTML(last.time)}</div></div><div class="track-actions"><button type="button" class="details">Ficha</button><button type="button" class="remove">Quitar</button></div>`;
  item.querySelector(".remove").addEventListener("click",()=>{removeTrackFromMap(storm.sid);item.remove();refreshCount()});
  item.querySelector(".details").addEventListener("click",()=>showStormDetails(storm));
  list.appendChild(item);refreshCount();
}
function refreshCount(){const n=document.querySelectorAll(".track-item").length;updateSelectedCount(n);document.getElementById("emptyState").style.display=n?"none":"block"}
function showStormDetails(s){
  const p=s.points;const last=p[p.length-1],first=p[0];
  const fmt=v=>v===null||v===undefined?"Sin datos":v;
  const win=last.wind===null?"Sin datos":`${last.wind} kt (${(last.wind*1.852).toFixed(1)} km/h)`;
  alert(`${s.name} · ${s.season}\nCuenca: ${s.basin}\nPuntos USA: ${p.length}\nInicio: ${first.time}\nÚltimo registro: ${last.time}\nUSA_AGENCY: ${last.agency}\nUSA_STATUS: ${last.status}\nUSA_WIND: ${win}\nUSA_PRES: ${fmt(last.pres)} mb\nUSA_LAT: ${last.lat}\nUSA_LON: ${last.lon}`);
}
