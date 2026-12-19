/* Mapa base. Las trayectorias reales se añadirán al conectar IBTrACS. */
let cycloneMap;

function initializeMap() {
  if (typeof L === "undefined") {
    document.getElementById("map").textContent = "No se pudo cargar Leaflet. Comprueba la conexión a Internet.";
    return;
  }
  cycloneMap = L.map("map", { worldCopyJump: true }).setView([18, -35], 2);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 8,
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(cycloneMap);
}

function showWorldView() {
  if (cycloneMap) cycloneMap.setView([18, -35], 2);
}
