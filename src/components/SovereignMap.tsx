import { useCallback, useEffect, useRef, useState } from 'react';
import maplibregl, { type GeoJSONSource, type StyleSpecification } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import airportsData from '../data/airports.json';
import highwaysData from '../data/highways.json';
import railwaysData from '../data/railways.json';
import crossBorderData from '../data/crossBorder.json';
import saudiRegionsGeo from '../data/saudiRegions.json';
import { useGameStore } from '../store/useGameStore';
import type { MapThemeMode } from '../types/game';

const STYLE_URLS: Record<MapThemeMode, string> = {
  day_sand: 'https://tiles.openfreemap.org/styles/positron',
  night_slate: 'https://tiles.openfreemap.org/styles/dark',
};

function getFallbackStyle(theme: MapThemeMode): StyleSpecification {
  return {
    version: 8,
    name: 'KSA Sovereign Fallback',
    sources: {},
    layers: [
      {
        id: 'background-sea',
        type: 'background',
        paint: {
          'background-color': theme === 'day_sand' ? '#8ECAE6' : '#0B2545',
        },
      },
    ],
  };
}

function hapticTap() {
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(10);
    }
  } catch {
    // Ignore on unsupported devices
  }
}

export function SovereignMap() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const appliedThemeRef = useRef<MapThemeMode | null>(null);
  const [mapReady, setMapReady] = useState(false);

  const mapTheme = useGameStore((s) => s.mapTheme);
  const showPlannedCorridors = useGameStore((s) => s.showPlannedCorridors);
  const highways = useGameStore((s) => s.highways);
  const airports = useGameStore((s) => s.airports);
  const railways = useGameStore((s) => s.railways);
  const crossBorder = useGameStore((s) => s.crossBorder);
  const layers = useGameStore((s) => s.layers);
  const showAramcoAirports = useGameStore((s) => s.showAramcoAirports);
  const cameraTarget = useGameStore((s) => s.cameraTarget);
  const sheetDetent = useGameStore((s) => s.sheetDetent);
  const selectEntity = useGameStore((s) => s.selectEntity);
  const togglePlannedCorridors = useGameStore((s) => s.togglePlannedCorridors);

  const installSovereignLayers = useCallback((map: maplibregl.Map, theme: MapThemeMode) => {
    const isDay = theme === 'day_sand';

    // 1. Clean up noisy foreign labels & create crisp land/sea contrast on base map
    let firstSymbolId: string | undefined;
    try {
      const existingLayers = map.getStyle()?.layers ?? [];
      for (const lyr of existingLayers) {
        if (lyr.type === 'symbol' && !firstSymbolId) {
          firstSymbolId = lyr.id;
        }
        if (lyr.type === 'background') {
          // Warm Saudi desert sand in Day mode; clear deep slate-charcoal in Night mode
          map.setPaintProperty(lyr.id, 'background-color', isDay ? '#F3EFE6' : '#162230');
        } else if (lyr.id.includes('water')) {
          if (lyr.type === 'fill') {
            // Unmistakable Red Sea & Arabian Gulf blue
            map.setPaintProperty(lyr.id, 'fill-color', isDay ? '#7CC2E8' : '#0B2D48');
          }
        } else if (lyr.type === 'symbol') {
          // Hide noisy foreign sub-province clutter; keep only country & major city names dimmed
          const isCountryOrWater =
            lyr.id.includes('country') || lyr.id.includes('water');
          if (!isCountryOrWater) {
            map.setLayoutProperty(lyr.id, 'visibility', 'none');
          } else {
            map.setPaintProperty(
              lyr.id,
              'text-color',
              isDay ? 'rgba(30, 41, 59, 0.55)' : 'rgba(203, 213, 225, 0.45)'
            );
          }
        } else if (lyr.id.includes('boundary')) {
          if (lyr.type === 'line') {
            map.setPaintProperty(
              lyr.id,
              'line-color',
              isDay ? 'rgba(71, 85, 105, 0.45)' : 'rgba(148, 163, 184, 0.38)'
            );
          }
        }
      }
    } catch {
      // Safe ignore on fallback style
    }

    // 2. Saudi 13 Administrative Regions — crisp sovereign highlight so Saudi borders stand out clearly
    if (!map.getSource('saudi-regions')) {
      map.addSource('saudi-regions', {
        type: 'geojson',
        data: saudiRegionsGeo as GeoJSON.FeatureCollection,
      });

      map.addLayer(
        {
          id: 'saudi-regions-fill',
          type: 'fill',
          source: 'saudi-regions',
          paint: {
            'fill-color': isDay ? '#EAE2D0' : '#1E2F42',
            'fill-opacity': isDay ? 0.55 : 0.62,
          },
        },
        firstSymbolId
      );

      map.addLayer(
        {
          id: 'saudi-regions-border',
          type: 'line',
          source: 'saudi-regions',
          paint: {
            'line-color': isDay ? '#948468' : '#3B5570',
            'line-width': 1.3,
            'line-opacity': 0.75,
            'line-dasharray': [3, 2],
          },
        },
        firstSymbolId
      );
    }

    // 3. AWS Terrarium Free 3D DEM Source
    if (!map.getSource('aws-terrarium')) {
      map.addSource('aws-terrarium', {
        type: 'raster-dem',
        tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
        encoding: 'terrarium',
        tileSize: 256,
        maxzoom: 12,
      });

      map.addLayer(
        {
          id: 'sarawat-hillshade',
          type: 'hillshade',
          source: 'aws-terrarium',
          layout: {
            visibility: useGameStore.getState().layers.terrain3d ? 'visible' : 'none',
          },
          paint: {
            'hillshade-exaggeration': 0.55,
            'hillshade-shadow-color': isDay ? '#8C7D65' : '#081018',
            'hillshade-highlight-color': isDay ? '#FFFDF8' : '#3A5673',
            'hillshade-accent-color': '#00875A',
          },
        },
        'saudi-regions-border'
      );
    }

    // 4. Highways Source with Casing (Border) + Clean Core for Google/Apple Maps clarity
    const highwayFeatures: GeoJSON.Feature[] = highwaysData.highways.map((h, idx) => ({
      type: 'Feature',
      id: idx + 1,
      properties: {
        highwayId: h.id,
        routeNumber: h.routeNumber,
        name: h.name,
        terrainType: h.terrainType,
      },
      geometry: {
        type: 'LineString',
        coordinates: h.coordinates,
      },
    }));

    if (!map.getSource('highways-source')) {
      map.addSource('highways-source', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: highwayFeatures },
      });

      // Outer high-contrast casing so roads never blend into background
      map.addLayer({
        id: 'highways-casing',
        type: 'line',
        source: 'highways-source',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-width': ['interpolate', ['linear'], ['zoom'], 4, 4.4, 9, 9.2],
          'line-color': isDay ? '#FFFFFF' : '#09111A',
          'line-opacity': 0.92,
        },
      });

      map.addLayer({
        id: 'highways-core',
        type: 'line',
        source: 'highways-source',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-width': [
            'interpolate',
            ['linear'],
            ['zoom'],
            4,
            ['match', ['get', 'terrainType'], 'urban', 3.0, 'mountain', 2.5, 2.3],
            9,
            ['match', ['get', 'terrainType'], 'urban', 6.4, 'mountain', 5.2, 4.8],
          ],
          'line-color': [
            'match',
            ['coalesce', ['feature-state', 'congestion'], 0],
            3,
            '#DC2626', // Critical bottleneck (Red)
            2,
            '#D97706', // Heavy traffic warning (Amber)
            1,
            '#10B981', // Smooth moderate (Bright Emerald)
            '#059669', // Free flow (Royal Green)
          ],
        },
      });
    }

    // Highway Route Number Shields (Saudi green badges with route numbers: 40, 15, 65, 10...)
    const shieldFeatures: GeoJSON.Feature[] = highwaysData.highways
      .filter((h) => !h.id.startsWith('urb-'))
      .map((h) => {
        const mid = h.coordinates[Math.floor(h.coordinates.length / 2)];
        return {
          type: 'Feature',
          properties: {
            highwayId: h.id,
            shield: h.routeNumber,
          },
          geometry: {
            type: 'Point',
            coordinates: mid,
          },
        };
      });

    if (!map.getSource('highway-shields-source')) {
      map.addSource('highway-shields-source', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: shieldFeatures },
      });

      map.addLayer({
        id: 'highway-shields-circle',
        type: 'circle',
        source: 'highway-shields-source',
        minzoom: 4.5,
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 4.5, 9, 8, 12],
          'circle-color': '#065F46',
          'circle-stroke-color': '#FFFFFF',
          'circle-stroke-width': 1.8,
        },
      });

      map.addLayer({
        id: 'highway-shields-label',
        type: 'symbol',
        source: 'highway-shields-source',
        minzoom: 4.5,
        layout: {
          'text-field': ['get', 'shield'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 4.5, 9, 8, 11],
          'text-allow-overlap': false,
        },
        paint: {
          'text-color': '#FFFFFF',
        },
      });
    }

    // 5. Cross-Border Corridors Source
    if (!map.getSource('crossborder-source')) {
      map.addSource('crossborder-source', {
        type: 'geojson',
        data: buildCrossBorderGeoJSON(useGameStore.getState().crossBorder),
      });

      map.addLayer({
        id: 'crossborder-line',
        type: 'line',
        source: 'crossborder-source',
        layout: {
          'line-cap': 'round',
          'line-join': 'round',
          visibility: useGameStore.getState().layers.neighbors ? 'visible' : 'none',
        },
        paint: {
          'line-width': ['interpolate', ['linear'], ['zoom'], 4, 2.6, 8, 5.0],
          'line-color': [
            'match',
            ['get', 'status'],
            'active',
            '#B45309',
            'under_construction',
            '#D97706',
            isDay ? '#64748B' : '#94A3B8',
          ],
          'line-dasharray': [2, 1.8],
          'line-opacity': 0.9,
        },
      });
    }

    // 6. Railways & Metro Source (Active vs Planned cleanly separated!)
    if (!map.getSource('railways-source')) {
      map.addSource('railways-source', {
        type: 'geojson',
        data: buildRailwaysGeoJSON(
          useGameStore.getState().railways,
          useGameStore.getState().showPlannedCorridors
        ),
      });

      map.addLayer({
        id: 'railways-casing',
        type: 'line',
        source: 'railways-source',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-width': ['interpolate', ['linear'], ['zoom'], 4, 4.2, 9, 7.5],
          'line-color': isDay ? '#FFFFFF' : '#08121E',
          'line-opacity': ['match', ['get', 'status'], 'planned', 0.4, 0.9],
        },
      });

      map.addLayer({
        id: 'railways-line',
        type: 'line',
        source: 'railways-source',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-width': ['interpolate', ['linear'], ['zoom'], 4, 2.4, 9, 4.8],
          'line-color': [
            'match',
            ['get', 'status'],
            'active',
            '#0284C7', // Crisp distinct Rail Blue/Cyan
            'under_construction',
            '#D97706',
            '#94A3B8',
          ],
          'line-dasharray': [2.5, 1.2],
        },
      });
    }

    // 7. All 29 Saudi Civil Airports + Arabic City & IATA Labels!
    if (!map.getSource('airports-source')) {
      map.addSource('airports-source', {
        type: 'geojson',
        data: buildAirportsGeoJSON(
          useGameStore.getState().airports,
          useGameStore.getState().showAramcoAirports
        ),
      });

      map.addLayer({
        id: 'airports-halo',
        type: 'circle',
        source: 'airports-source',
        paint: {
          'circle-radius': [
            'interpolate',
            ['linear'],
            ['zoom'],
            4,
            ['match', ['get', 'category'], 'hub', 13, 'aramco', 4, 8],
            8,
            ['match', ['get', 'category'], 'hub', 22, 'aramco', 7, 14],
          ],
          'circle-color': [
            'case',
            ['get', 'underConstruction'],
            '#F59E0B',
            ['>=', ['get', 'utilizationPct'], 105],
            '#EF4444',
            ['>=', ['get', 'utilizationPct'], 90],
            '#F59E0B',
            '#10B981',
          ],
          'circle-opacity': isDay ? 0.25 : 0.32,
        },
      });

      map.addLayer({
        id: 'airports-core',
        type: 'circle',
        source: 'airports-source',
        paint: {
          'circle-radius': [
            'interpolate',
            ['linear'],
            ['zoom'],
            4,
            ['match', ['get', 'category'], 'hub', 7.2, 'aramco', 3.0, 4.6],
            8,
            ['match', ['get', 'category'], 'hub', 11.5, 'aramco', 4.8, 7.5],
          ],
          'circle-color': [
            'case',
            ['==', ['get', 'category'], 'aramco'],
            '#64748B',
            ['get', 'underConstruction'],
            '#F59E0B',
            ['>=', ['get', 'utilizationPct'], 105],
            '#DC2626',
            ['>=', ['get', 'utilizationPct'], 90],
            '#D97706',
            '#059669',
          ],
          'circle-stroke-width': 2.2,
          'circle-stroke-color': '#FFFFFF',
        },
      });

      // Major Hub Labels visible immediately at country zoom (Riyadh, Jeddah, Madinah, Dammam, Abha, NEOM, Tabuk...)
      map.addLayer({
        id: 'airports-labels-major',
        type: 'symbol',
        source: 'airports-source',
        filter: ['in', ['get', 'iata'], ['literal', ['RUH', 'JED', 'MED', 'DMM', 'AHB', 'TUU', 'GIZ', 'ULH', 'ELQ', 'NUM']]],
        layout: {
          'text-field': ['get', 'shortLabel'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 4, 11, 8, 13],
          'text-offset': [0, 1.25],
          'text-anchor': 'top',
          'text-allow-overlap': false,
        },
        paint: {
          'text-color': isDay ? '#0F172A' : '#F8FAFC',
          'text-halo-color': isDay ? 'rgba(255,255,255,0.95)' : 'rgba(11,16,20,0.95)',
          'text-halo-width': 2.0,
        },
      });

      // Remaining Regional/Domestic Airport Labels appear smoothly as player zooms in
      map.addLayer({
        id: 'airports-labels-regional',
        type: 'symbol',
        source: 'airports-source',
        minzoom: 5.6,
        filter: ['!', ['in', ['get', 'iata'], ['literal', ['RUH', 'JED', 'MED', 'DMM', 'AHB', 'TUU', 'GIZ', 'ULH', 'ELQ', 'NUM']]]],
        layout: {
          'text-field': ['get', 'shortLabel'],
          'text-size': 11,
          'text-offset': [0, 1.15],
          'text-anchor': 'top',
        },
        paint: {
          'text-color': isDay ? '#1E293B' : '#E2E8F0',
          'text-halo-color': isDay ? 'rgba(255,255,255,0.92)' : 'rgba(11,16,20,0.92)',
          'text-halo-width': 1.8,
        },
      });
    }

    // Re-apply highway feature states right after style load
    const curHighways = useGameStore.getState().highways;
    for (const hw of Object.values(curHighways)) {
      map.setFeatureState(
        { source: 'highways-source', id: hw.numericFeatureId },
        { congestion: hw.congestionLevel, vc: hw.vcRatio }
      );
    }

    setMapReady(true);
  }, []);

  // Initialize MapLibre GL JS once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    try {
      maplibregl.setRTLTextPlugin(
        'https://unpkg.com/@mapbox/mapbox-gl-rtl-text@0.3.0/dist/mapbox-gl-rtl-text.js',
        true
      );
    } catch {
      // Already registered or offline
    }

    const initialTheme = useGameStore.getState().mapTheme;
    appliedThemeRef.current = initialTheme;
    let loadedOnce = false;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: STYLE_URLS[initialTheme],
      center: [44.2, 24.2],
      zoom: 4.65,
      minZoom: 2.1,
      maxZoom: 13.5,
      pitch: 12,
      bearing: 0,
      attributionControl: false,
    });

    mapRef.current = map;

    map.addControl(
      new maplibregl.AttributionControl({
        compact: true,
        customAttribution: 'OpenFreeMap • © OpenStreetMap',
      }),
      'bottom-left'
    );

    const onInitialLoad = () => {
      if (loadedOnce) return;
      loadedOnce = true;
      installSovereignLayers(map, useGameStore.getState().mapTheme);
    };

    map.once('load', onInitialLoad);

    const fallbackTimer = window.setTimeout(() => {
      if (!loadedOnce && mapRef.current) {
        const th = useGameStore.getState().mapTheme;
        map.setStyle(getFallbackStyle(th));
        map.once('styledata', () => {
          loadedOnce = true;
          installSovereignLayers(map, th);
        });
      }
    }, 4500);

    // Thumb-friendly entity tap handler
    map.on('click', (e) => {
      const bbox: [maplibregl.PointLike, maplibregl.PointLike] = [
        [e.point.x - 16, e.point.y - 16],
        [e.point.x + 16, e.point.y + 16],
      ];

      const querySafe = (layerIds: string[]) => {
        const existing = layerIds.filter((id) => Boolean(map.getLayer(id)));
        return existing.length > 0 ? map.queryRenderedFeatures(bbox, { layers: existing }) : [];
      };

      const airportHits = querySafe(['airports-core', 'airports-halo', 'airports-labels-major', 'airports-labels-regional']);
      if (airportHits.length > 0) {
        const props = airportHits[0].properties;
        if (props?.iata && props.category !== 'aramco') {
          hapticTap();
          selectEntity({ type: 'airport', id: String(props.iata) });
          return;
        }
      }

      const railHits = querySafe(['railways-line', 'railways-casing']);
      if (railHits.length > 0 && railHits[0].properties?.railwayId) {
        hapticTap();
        selectEntity({ type: 'railway', id: String(railHits[0].properties.railwayId) });
        return;
      }

      const cbHits = querySafe(['crossborder-line']);
      if (cbHits.length > 0 && cbHits[0].properties?.projectId) {
        hapticTap();
        selectEntity({ type: 'cross_border', id: String(cbHits[0].properties.projectId) });
        return;
      }

      const hwyHits = querySafe(['highways-core', 'highways-casing', 'highway-shields-circle']);
      if (hwyHits.length > 0 && hwyHits[0].properties?.highwayId) {
        hapticTap();
        selectEntity({ type: 'highway', id: String(hwyHits[0].properties.highwayId) });
      }
    });

    return () => {
      window.clearTimeout(fallbackTimer);
      map.remove();
      mapRef.current = null;
    };
  }, [installSovereignLayers, selectEntity]);

  // Switch between Day Sand & Night Slate cleanly when user taps theme button
  useEffect(() => {
    const map = mapRef.current;
    if (!map || appliedThemeRef.current === mapTheme) return;

    appliedThemeRef.current = mapTheme;
    setMapReady(false);
    map.setStyle(STYLE_URLS[mapTheme]);
    map.once('style.load', () => {
      installSovereignLayers(map, mapTheme);
    });
  }, [mapTheme, installSovereignLayers]);

  // 60fps MapLibre Feature-State congestion updates
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !map.getSource('highways-source')) return;

    for (const hw of Object.values(highways)) {
      map.setFeatureState(
        { source: 'highways-source', id: hw.numericFeatureId },
        { congestion: hw.congestionLevel, vc: hw.vcRatio }
      );
    }
  }, [highways, mapReady]);

  // Update Airports GeoJSON
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const src = map.getSource('airports-source') as GeoJSONSource | undefined;
    if (src) {
      src.setData(buildAirportsGeoJSON(airports, showAramcoAirports));
    }
  }, [airports, showAramcoAirports, mapReady]);

  // Update Railways GeoJSON (respecting active vs planned clutter toggle)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const src = map.getSource('railways-source') as GeoJSONSource | undefined;
    if (src) {
      src.setData(buildRailwaysGeoJSON(railways, showPlannedCorridors));
    }
  }, [railways, showPlannedCorridors, mapReady]);

  // Update Cross-Border GeoJSON
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const src = map.getSource('crossborder-source') as GeoJSONSource | undefined;
    if (src) {
      src.setData(buildCrossBorderGeoJSON(crossBorder));
    }
  }, [crossBorder, mapReady]);

  // Toggle Layer Visibilities & 3D Terrain
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const setVis = (ids: string[], visible: boolean) => {
      for (const id of ids) {
        if (map.getLayer(id)) {
          map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none');
        }
      }
    };

    setVis(
      ['highways-casing', 'highways-core', 'highway-shields-circle', 'highway-shields-label'],
      layers.highways
    );
    setVis(['railways-casing', 'railways-line'], layers.railways);
    setVis(
      ['airports-halo', 'airports-core', 'airports-labels-major', 'airports-labels-regional'],
      layers.airports
    );
    setVis(['crossborder-line'], layers.neighbors);
    setVis(['sarawat-hillshade'], layers.terrain3d);

    try {
      if (layers.terrain3d) {
        map.setTerrain({ source: 'aws-terrarium', exaggeration: 1.55 });
        map.easeTo({ pitch: 50, duration: 700 });
      } else {
        map.setTerrain(null);
        map.easeTo({ pitch: 12, duration: 550 });
      }
    } catch {
      // Ignore while DEM tiles stream
    }
  }, [layers, mapReady]);

  // Fly camera to selected target (offsets center upward when half-sheet is open so target isn't covered!)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !cameraTarget) return;

    const latOffset = sheetDetent === 'half' ? 1.15 : 0.25;
    map.flyTo({
      center: [cameraTarget.lng, cameraTarget.lat - latOffset],
      zoom: cameraTarget.zoom,
      pitch: cameraTarget.pitch ?? (layers.terrain3d ? 50 : 16),
      duration: 850,
      essential: true,
    });
  }, [cameraTarget, mapReady, layers.terrain3d, sheetDetent]);

  return (
    <div
      className={`relative h-full w-full overflow-hidden ${
        mapTheme === 'day_sand' ? 'bg-[#8ECAE6]' : 'bg-[#0B2D48]'
      }`}
    >
      <div ref={containerRef} id="sovereign-map-canvas" className="h-full w-full" />

      {/* Clear Visual Map Legend Pill (Top-Left above map, never hides behind sheet) */}
      <div
        id="map-visual-legend"
        className="pointer-events-auto absolute left-2.5 top-[104px] z-20 flex flex-col gap-1.5 rounded-2xl border border-white/15 bg-[#0B1014]/88 px-2.5 py-2 text-[10px] text-slate-100 shadow-lg backdrop-blur-md"
      >
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#059669]" />
            سالك
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#D97706]" />
            مزدحم
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#DC2626]" />
            اختناق
          </span>
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-1">
          <span className="flex items-center gap-1 text-[#38BDF8]">
            <span className="inline-block h-0.5 w-3.5 border-b-2 border-dashed border-[#38BDF8]" />
            قطار عامل
          </span>
          <button
            type="button"
            onClick={togglePlannedCorridors}
            className={`rounded-md px-1.5 py-0.5 text-[9px] font-bold transition ${
              showPlannedCorridors
                ? 'bg-[#D4AF37] text-[#0B1014]'
                : 'bg-white/10 text-slate-300'
            }`}
          >
            {showPlannedCorridors ? 'المقترحة: ظاهرة' : '+ المسارات المقترحة'}
          </button>
        </div>
      </div>
    </div>
  );
}

function buildAirportsGeoJSON(
  runtimeMap: ReturnType<typeof useGameStore.getState>['airports'],
  includeAramco: boolean
): GeoJSON.FeatureCollection {
  const features: GeoJSON.Feature[] = airportsData.airports.map((a) => {
    const rt = runtimeMap[a.iata];
    const util = rt?.utilizationPct ?? a.utilizationPct;
    return {
      type: 'Feature',
      properties: {
        iata: a.iata,
        name: a.name,
        city: a.city,
        shortLabel: `${a.city} (${a.iata})`,
        category: a.category,
        utilizationPct: util,
        underConstruction: rt?.underConstruction ?? false,
      },
      geometry: {
        type: 'Point',
        coordinates: [a.lng, a.lat],
      },
    };
  });

  if (includeAramco) {
    for (const ar of airportsData.aramcoLogisticsAirports) {
      features.push({
        type: 'Feature',
        properties: {
          iata: ar.icao,
          name: ar.name,
          city: ar.name,
          shortLabel: ar.name,
          category: 'aramco',
          utilizationPct: 45,
          underConstruction: false,
        },
        geometry: {
          type: 'Point',
          coordinates: [ar.lng, ar.lat],
        },
      });
    }
  }

  return { type: 'FeatureCollection', features };
}

function buildRailwaysGeoJSON(
  runtimeMap: ReturnType<typeof useGameStore.getState>['railways'],
  showPlanned: boolean
): GeoJSON.FeatureCollection {
  const visibleRails = railwaysData.railways.filter((r) => {
    const status = runtimeMap[r.id]?.status ?? r.status;
    return showPlanned || status !== 'planned';
  });

  return {
    type: 'FeatureCollection',
    features: visibleRails.map((r) => ({
      type: 'Feature',
      properties: {
        railwayId: r.id,
        name: r.name,
        status: runtimeMap[r.id]?.status ?? r.status,
      },
      geometry: {
        type: 'LineString',
        coordinates: r.coordinates,
      },
    })),
  };
}

function buildCrossBorderGeoJSON(
  runtimeMap: ReturnType<typeof useGameStore.getState>['crossBorder']
): GeoJSON.FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: crossBorderData.projects.map((p) => ({
      type: 'Feature',
      properties: {
        projectId: p.id,
        title: p.title,
        status: runtimeMap[p.id]?.status ?? p.status,
      },
      geometry: {
        type: 'LineString',
        coordinates: p.coordinates,
      },
    })),
  };
}
