/* Mapa Leaflet y capas de trayectorias. */
let cycloneMap;
const trackLayers = new Map();
const trackColors = ["#ff5c5c","#42d6a4","#ffd166","#8b9cff","#e879f9","#ff9f43","#5ee7ff","#c3e66b"];
function initializeMap() {
  const el=document.getElementById("map");
  if (typeof L === "undefined") { el.textContent="No se pudo cargar Leaflet. Comprueba la conexión a Internet."; return; }
  cycloneMap=L.map("map",{worldCopyJump:true}).setView([18,-35],2);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:8,attribution:"&copy; OpenStreetMap contributors"}).addTo(cycloneMap);
}
function showWorldView(){if(cycloneMap)cycloneMap.setView([18,-35],2)}
function addTrackToMap(storm){
  if(!cycloneMap||!storm.points.length)return;
  if(trackLayers.has(storm.sid))removeTrackFromMap(storm.sid);
  const color=trackColors[trackLayers.size%trackColors.length];
  const valid=storm.points.filter(p=>Number.isFinite(p.lat)&&Number.isFinite(p.lon));
  if(!valid.length)return;
  const line=L.polyline(valid.map(p=>[p.lat,p.lon]),{color,weight:3,opacity:.9}).addTo(cycloneMap);
  L.circleMarker([valid[0].lat,valid[0].lon],{radius:5,color,fillOpacity:1}).addTo(cycloneMap).bindPopup(`${storm.name} · inicio`);
  L.circleMarker([valid[valid.length-1].lat,valid[valid.length-1].lon],{radius:5,color,fillOpacity:1}).addTo(cycloneMap).bindPopup(`${storm.name} · último punto`);
  trackLayers.set(storm.sid,{line,color,storm});
  cycloneMap.fitBounds(line.getBounds(),{padding:[25,25],maxZoom:6});
  return color;
}
function removeTrackFromMap(sid){const layer=trackLayers.get(sid);if(layer){cycloneMap.removeLayer(layer.line);trackLayers.delete(sid)}}
