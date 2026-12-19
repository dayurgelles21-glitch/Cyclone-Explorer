/* Punto de entrada de Cyclone Explorer. */
document.addEventListener("DOMContentLoaded", () => {
  initializeMap();
  document.getElementById("worldView").addEventListener("click", showWorldView);
  updateSelectedCount(0);
});

function updateSelectedCount(count) {
  document.getElementById("selectedCount").textContent =
    `${count} ${count === 1 ? "seleccionada" : "seleccionadas"}`;
}
