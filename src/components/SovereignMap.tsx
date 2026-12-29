import { useEffect, useRef, useState } from 'react';
import maplibregl, { type GeoJSONSource, type StyleSpecification } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import airportsData from '../data/airports.json';
import highwaysData from '../data/highways.json';
import railwaysData from '../data/railways.json';
import crossBorderData from '../data/crossBorder.json';
import saudiRegionsGeo from '../data/saudiRegions.json';
import { useGameStore } from '../store/useGameStore';

const FALLBACK_DARK_STYLE: StyleSpecification = {
  version: 8,
  name: 'KSA Sovereign Obsidian Fallback',
  sources: {},
  layers: [
    {
      id: 'background-sea',
      type: 'background',
      paint: {
        'background-color': '#071622',
      },
    },
  ],
};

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
  const [mapReady, setMapReady] = useState(false);

  const highways = useGameStore((s) => s.highways);
  const airports = useGameStore((s) => s.airports);
  const railways = useGameStore((s) => s.railways);
  const crossBorder = useGameStore((s) => s.crossBorder);
  const layers = useGameStore((s) => s.layers);
  const showAramcoAirports = useGameStore((s) => s.showAramcoAirports);
  const cameraTarget = useGameStore((s) => s.cameraTarget);
  const selectEntity = useGameStore((s) => s.selectEntity);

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

    let initializedLayers = false;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: 'https://tiles.openfreemap.org/styles/dark',
      center: [44.2, 24.1],
      zoom: 4.55,
      minZoom: 3.6,
      maxZoom: 13.5,
      pitch: 18,
      bearing: 0,
      attributionControl: false,
    });

    mapRef.current = map;

    map.addControl(
      new maplibregl.AttributionControl({
        compact: true,
        customAttribution: 'OpenFreeMap • © OpenStreetMap • AWS Terrarium',
      }),
      'bottom-left'
    );

    const setupSovereignLayers = () => {
      if (initializedLayers || !mapRef.current) return;
      initializedLayers = true;

      // Recolor OpenFreeMap dark base layers to match Vision 2030 Executive Obsidian & Deep Navy
      try {
        const existingLayers = map.getStyle()?.layers ?? [];
        for (const lyr of existingLayers) {
          if (lyr.type === 'background') {
            map.setPaintProperty(lyr.id, 'background-color', '#0B1014');
          } else if (lyr.id.includes('water')) {
            if (lyr.type === 'fill') {
              map.setPaintProperty(lyr.id, 'fill-color', '#071622');
            }
          }
        }
      } catch {
        // Safe ignore for fallback style
      }

      // 0. 13 Saudi Administrative Regions GeoJSON
      if (!map.getSource('saudi-regions')) {
        map.addSource('saudi-regions', {
          type: 'geojson',
          data: saudiRegionsGeo as GeoJSON.FeatureCollection,
        });

        map.addLayer({
          id: 'saudi-regions-fill',
          type: 'fill',
          source: 'saudi-regions',
          paint: {
            'fill-color': '#0B1014',
            'fill-opacity': 0.42,
          },
        });

        map.addLayer({
          id: 'saudi-regions-border',
          type: 'line',
          source: 'saudi-regions',
          paint: {
            'line-color': '#1E2D3B',
            'line-width': 1.1,
            'line-opacity': 0.65,
            'line-dasharray': [3, 2],
          },
        });
      }

      // 1. AWS Terrarium Free 3D DEM Source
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
            layout: { visibility: 'none' },
            paint: {
              'hillshade-exaggeration': 0.6,
              'hillshade-shadow-color': '#03070A',
              'hillshade-highlight-color': '#2B4257',
              'hillshade-accent-color': '#00875A',
            },
          },
          'saudi-regions-border'
        );
      }

      // 2. Highways Source with explicit top-level numeric feature IDs for 60fps Feature-State updates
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

      map.addSource('highways-source', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: highwayFeatures,
        },
      });

      map.addLayer({
        id: 'highways-glow',
        type: 'line',
        source: 'highways-source',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-width': ['interpolate', ['linear'], ['zoom'], 4, 5, 9, 13],
          'line-opacity': 0.24,
          'line-blur': 3,
          'line-color': [
            'match',
            ['coalesce', ['feature-state', 'congestion'], 0],
            3,
            '#E53935',
            2,
            '#D4AF37',
            1,
            '#10B981',
            '#00875A',
          ],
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
            ['match', ['get', 'terrainType'], 'urban', 3.4, 'mountain', 2.6, 2.4],
            9,
            ['match', ['get', 'terrainType'], 'urban', 7.0, 'mountain', 5.4, 5.0],
          ],
          'line-color': [
            'match',
            ['coalesce', ['feature-state', 'congestion'], 0],
            3,
            '#E53935',
            2,
            '#D4AF37',
            1,
            '#10B981',
            '#00875A',
          ],
        },
      });

      // Highway Shield Points at corridor midpoints
      const shieldFeatures: GeoJSON.Feature[] = highwaysData.highways.map((h) => {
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

      map.addSource('highway-shields-source', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: shieldFeatures },
      });

      map.addLayer({
        id: 'highway-shields-circle',
        type: 'circle',
        source: 'highway-shields-source',
        minzoom: 5.1,
        paint: {
          'circle-radius': 10,
          'circle-color': '#0B1014',
          'circle-stroke-color': '#00875A',
          'circle-stroke-width': 1.5,
        },
      });

      // 3. Cross-Border Corridors Source
      map.addSource('crossborder-source', {
        type: 'geojson',
        data: buildCrossBorderGeoJSON(useGameStore.getState().crossBorder),
      });

      map.addLayer({
        id: 'crossborder-line',
        type: 'line',
        source: 'crossborder-source',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-width': ['interpolate', ['linear'], ['zoom'], 4, 2.5, 8, 5.2],
          'line-color': [
            'match',
            ['get', 'status'],
            'active',
            '#D4AF37',
            'under_construction',
            '#F59E0B',
            '#94A3B8',
          ],
          'line-dasharray': [2, 1.6],
          'line-opacity': 0.88,
        },
      });

      // 4. Railways & Metro Source
      map.addSource('railways-source', {
        type: 'geojson',
        data: buildRailwaysGeoJSON(useGameStore.getState().railways),
      });

      map.addLayer({
        id: 'railways-glow',
        type: 'line',
        source: 'railways-source',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-width': ['interpolate', ['linear'], ['zoom'], 4, 4.5, 9, 10],
          'line-color': [
            'match',
            ['get', 'status'],
            'active',
            '#00C2D1',
            'under_construction',
            '#D4AF37',
            '#475569',
          ],
          'line-opacity': ['match', ['get', 'status'], 'active', 0.25, 0.12],
          'line-blur': 2.5,
        },
      });

      map.addLayer({
        id: 'railways-line',
        type: 'line',
        source: 'railways-source',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-width': ['interpolate', ['linear'], ['zoom'], 4, 2.2, 9, 4.6],
          'line-color': [
            'match',
            ['get', 'status'],
            'active',
            '#00C2D1',
            'under_construction',
            '#D4AF37',
            '#64748B',
          ],
          'line-dasharray': [3, 1.5],
        },
      });

      // 5. All 29 Saudi Civil Airports (+ Optional Aramco Logistics Airstrips)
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
            ['match', ['get', 'category'], 'hub', 12, 'aramco', 4, 7.5],
            8,
            ['match', ['get', 'category'], 'hub', 22, 'aramco', 7, 13],
          ],
          'circle-color': [
            'case',
            ['get', 'underConstruction'],
            '#D4AF37',
            ['>=', ['get', 'utilizationPct'], 105],
            '#E53935',
            ['>=', ['get', 'utilizationPct'], 90],
            '#D4AF37',
            '#00875A',
          ],
          'circle-opacity': 0.26,
          'circle-blur': 0.4,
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
            ['match', ['get', 'category'], 'hub', 6.2, 'aramco', 2.8, 4.2],
            8,
            ['match', ['get', 'category'], 'hub', 10.5, 'aramco', 4.5, 7.0],
          ],
          'circle-color': '#0B1014',
          'circle-stroke-width': ['match', ['get', 'category'], 'hub', 2.6, 1.8],
          'circle-stroke-color': [
            'case',
            ['==', ['get', 'category'], 'aramco'],
            '#94A3B8',
            ['get', 'underConstruction'],
            '#D4AF37',
            ['>=', ['get', 'utilizationPct'], 105],
            '#E53935',
            ['>=', ['get', 'utilizationPct'], 90],
            '#D4AF37',
            '#00875A',
          ],
        },
      });

      // Interactive Tap Handlers (Thumb-friendly hit detection)
      map.on('click', (e) => {
        const bbox: [maplibregl.PointLike, maplibregl.PointLike] = [
          [e.point.x - 14, e.point.y - 14],
          [e.point.x + 14, e.point.y + 14],
        ];

        const airportHits = map.queryRenderedFeatures(bbox, { layers: ['airports-core', 'airports-halo'] });
        if (airportHits.length > 0) {
          const props = airportHits[0].properties;
          if (props?.iata && props.category !== 'aramco') {
            hapticTap();
            selectEntity({ type: 'airport', id: String(props.iata) });
            return;
          }
        }

        const railHits = map.queryRenderedFeatures(bbox, { layers: ['railways-line', 'railways-glow'] });
        if (railHits.length > 0 && railHits[0].properties?.railwayId) {
          hapticTap();
          selectEntity({ type: 'railway', id: String(railHits[0].properties.railwayId) });
          return;
        }

        const cbHits = map.queryRenderedFeatures(bbox, { layers: ['crossborder-line'] });
        if (cbHits.length > 0 && cbHits[0].properties?.projectId) {
          hapticTap();
          selectEntity({ type: 'cross_border', id: String(cbHits[0].properties.projectId) });
          return;
        }

        const hwyHits = map.queryRenderedFeatures(bbox, {
          layers: ['highways-core', 'highways-glow', 'highway-shields-circle'],
        });
        if (hwyHits.length > 0 && hwyHits[0].properties?.highwayId) {
          hapticTap();
          selectEntity({ type: 'highway', id: String(hwyHits[0].properties.highwayId) });
        }
      });

      setMapReady(true);
    };

    map.once('load', setupSovereignLayers);

    // Fallback safety timer if OpenFreeMap tiles are unreachable/offline
    const fallbackTimer = window.setTimeout(() => {
      if (!initializedLayers && mapRef.current) {
        map.setStyle(FALLBACK_DARK_STYLE);
        map.once('styledata', setupSovereignLayers);
      }
    }, 4500);

    map.on('error', () => {
      if (!initializedLayers && mapRef.current) {
        map.setStyle(FALLBACK_DARK_STYLE);
        map.once('styledata', setupSovereignLayers);
      }
    });

    return () => {
      window.clearTimeout(fallbackTimer);
      map.remove();
      mapRef.current = null;
    };
  }, [selectEntity]);

  // Deliverable 2: 60fps MapLibre Feature-State congestion updates without rebuilding GeoJSON!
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

  // Update Airports GeoJSON when capacity/construction changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const src = map.getSource('airports-source') as GeoJSONSource | undefined;
    if (src) {
      src.setData(buildAirportsGeoJSON(airports, showAramcoAirports));
    }
  }, [airports, showAramcoAirports, mapReady]);

  // Update Railways GeoJSON when status changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const src = map.getSource('railways-source') as GeoJSONSource | undefined;
    if (src) {
      src.setData(buildRailwaysGeoJSON(railways));
    }
  }, [railways, mapReady]);

  // Update Cross-Border GeoJSON when diplomacy/construction progresses
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const src = map.getSource('crossborder-source') as GeoJSONSource | undefined;
    if (src) {
      src.setData(buildCrossBorderGeoJSON(crossBorder));
    }
  }, [crossBorder, mapReady]);

  // Toggle Layer Visibilities & 3D AWS Terrarium Terrain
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

    setVis(['highways-glow', 'highways-core', 'highway-shields-circle'], layers.highways);
    setVis(['railways-glow', 'railways-line'], layers.railways);
    setVis(['airports-halo', 'airports-core'], layers.airports);
    setVis(['crossborder-line'], layers.neighbors);
    setVis(['sarawat-hillshade'], layers.terrain3d);

    try {
      if (layers.terrain3d) {
        map.setTerrain({ source: 'aws-terrarium', exaggeration: 1.55 });
        map.easeTo({ pitch: 52, duration: 750 });
      } else {
        map.setTerrain(null);
        map.easeTo({ pitch: 18, duration: 600 });
      }
    } catch {
      // Ignore if DEM tiles still streaming
    }
  }, [layers, mapReady]);

  // Fly camera to selected target
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !cameraTarget) return;

    map.flyTo({
      center: [cameraTarget.lng, cameraTarget.lat - 0.35],
      zoom: cameraTarget.zoom,
      pitch: cameraTarget.pitch ?? (layers.terrain3d ? 52 : 24),
      duration: 900,
      essential: true,
    });
  }, [cameraTarget, mapReady, layers.terrain3d]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#071622]">
      <div ref={containerRef} id="sovereign-map-canvas" className="h-full w-full" />
      {/* Subtle top and bottom vignette for luxury HUD legibility */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#0B1014]/90 via-[#0B1014]/35 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#0B1014]/95 via-[#0B1014]/40 to-transparent" />
    </div>
  );
}

function buildAirportsGeoJSON(
  runtimeMap: ReturnType<typeof useGameStore.getState>['airports'],
  includeAramco: boolean
): GeoJSON.FeatureCollection {
  const features: GeoJSON.Feature[] = airportsData.airports.map((a) => {
    const rt = runtimeMap[a.iata];
    return {
      type: 'Feature',
      properties: {
        iata: a.iata,
        name: a.name,
        category: a.category,
        utilizationPct: rt?.utilizationPct ?? a.utilizationPct,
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
  runtimeMap: ReturnType<typeof useGameStore.getState>['railways']
): GeoJSON.FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: railwaysData.railways.map((r) => ({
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
