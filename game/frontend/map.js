/**
 * map.js — SVG Europe map rendering and interaction
 *
 * Expects:
 *   - An <svg id="europe-map"> in the DOM
 *   - window.gameState.regions  (array of region objects from API)
 *   - window.onRegionClick(regionId) callback to be set by app.js
 */

const MAP_WIDTH  = 900;
const MAP_HEIGHT = 620;

let regionsData = [];  // cached from API

/**
 * Initialize the SVG map with all regions.
 * @param {Array} regions - array of region objects from /api/world/regions
 */
function initMap(regions) {
  regionsData = regions;

  const svg = document.getElementById('europe-map');
  svg.setAttribute('viewBox', `0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');

  // Ocean background
  const ocean = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  ocean.setAttribute('width', MAP_WIDTH);
  ocean.setAttribute('height', MAP_HEIGHT);
  ocean.setAttribute('class', 'map-ocean');
  svg.appendChild(ocean);

  // Title watermark
  const title = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  title.setAttribute('x', MAP_WIDTH / 2);
  title.setAttribute('y', MAP_HEIGHT - 8);
  title.setAttribute('text-anchor', 'middle');
  title.setAttribute('fill', '#1a2015');
  title.setAttribute('font-size', '11');
  title.setAttribute('font-family', 'Georgia, serif');
  title.textContent = 'Europa Medievalis';
  svg.appendChild(title);

  // Render each region
  regions.forEach(region => {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('id', `group-${region.id}`);

    // Polygon
    const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
    poly.setAttribute('points', region.svg_points);
    poly.setAttribute('class', 'region');
    poly.setAttribute('data-id', region.id);
    poly.setAttribute('data-name', region.name);

    poly.addEventListener('click', () => {
      if (typeof window.onRegionClick === 'function') {
        window.onRegionClick(region.id);
      }
    });

    // Tooltip title
    const titleEl = document.createElementNS('http://www.w3.org/2000/svg', 'title');
    titleEl.textContent = `${region.name} — ${region.capital}`;
    poly.appendChild(titleEl);

    g.appendChild(poly);

    // Label
    const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    text.setAttribute('x', region.label_x);
    text.setAttribute('y', region.label_y);
    text.setAttribute('class', 'region-label');
    text.setAttribute('id', `label-${region.id}`);
    text.textContent = region.name;
    g.appendChild(text);

    svg.appendChild(g);
  });
}

/**
 * Update map visual state after player moves.
 * @param {string} activeId   - current region id
 * @param {string[]} neighbors - adjacent region ids
 */
function updateMapState(activeId, neighbors) {
  regionsData.forEach(region => {
    const poly  = document.querySelector(`[data-id="${region.id}"]`);
    const label = document.getElementById(`label-${region.id}`);
    if (!poly) return;

    poly.classList.remove('active', 'neighbor');
    label.classList.remove('active');

    if (region.id === activeId) {
      poly.classList.add('active');
      label.classList.add('active');
    } else if (neighbors.includes(region.id)) {
      poly.classList.add('neighbor');
    }
  });

  // Scroll active region into view by bumping it to top of SVG z-order
  const activeGroup = document.getElementById(`group-${activeId}`);
  if (activeGroup) {
    activeGroup.parentNode.appendChild(activeGroup);
  }
}

/**
 * Get region data by id from local cache.
 */
function getRegionById(id) {
  return regionsData.find(r => r.id === id) || null;
}
