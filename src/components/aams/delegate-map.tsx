'use client';

import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Compass, Layers, PanelRightOpen, RefreshCw, X } from 'lucide-react';
import { resolveDashboardHref } from '@/config/page-titles';
import 'leaflet/dist/leaflet.css';
import type { EmployeeLocation, Branch, GatheringZone, ShiftRouteResponse } from '@/types/aams';
import { employeeApi } from '@/lib/aams/services';
import {
  DEFAULT_ZOOM,
  TAIF_CENTER,
  buildDelegateMarkerHtml,
  buildDelegatePopupHtml,
  buildGatheringPopupHtml,
  getDelegateMarkerStyle,
  getLocationFreshness,
  getSafeAvatarUrl
} from '@/components/aams/delegate-map-html';
import type { DelegateShiftFilter } from '@/components/aams/delegate-map-controls';
import { DelegateMapSidebar } from '@/components/aams/delegate-map-sidebar';

export { getSafeAvatarUrl };

type MapTileMode = 'streets' | 'hybrid';

const TILE_LAYERS: Record<MapTileMode, { url: string; label: string; attribution: string }> = {
  streets: {
    url: 'https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}&hl=ar',
    label: 'خريطة تفصيلية',
    attribution: '&copy; Google Maps'
  },
  hybrid: {
    url: 'https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}&hl=ar',
    label: 'قمر صناعي',
    attribution: '&copy; Google Satellite'
  }
};

interface DelegateMapProps {
  employees: EmployeeLocation[];
  gatherings?: GatheringZone[];
  branches?: Branch[];
  isLoading?: boolean;
  onRefresh?: () => void;
  selectedBranchId?: string;
  onSelectBranchId?: (id: string) => void;
}

export default function DelegateMap({
  employees = [],
  gatherings = [],
  branches = [],
  isLoading = false,
  onRefresh,
  selectedBranchId = '',
  onSelectBranchId
}: DelegateMapProps) {
  const router = useRouter();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const tileLayerRef = useRef<any>(null);
  const markersGroupRef = useRef<any>(null);
  const markersByIdRef = useRef<Map<string, any>>(new Map());
  const routeLayerRef = useRef<any>(null);
  const gatheringsLayerRef = useRef<any>(null);
  const hasAutoFocusedRef = useRef(false);
  const userCoordsRef = useRef<[number, number] | null>(null);

  const [search, setSearch] = useState('');
  const [filterShift, setFilterShift] = useState<DelegateShiftFilter>('ALL');
  const [selectedEmpId, setSelectedEmpId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [tileMode, setTileMode] = useState<MapTileMode>('streets');
  const [mapReady, setMapReady] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [activeRoute, setActiveRoute] = useState<{
    empName: string;
    data: ShiftRouteResponse;
  } | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 15_000);
    return () => clearInterval(timer);
  }, []);

  const filteredEmployees = useMemo(() => {
    return employees.filter((emp) => {
      if (selectedBranchId && emp.branch_id !== selectedBranchId) return false;
      if (filterShift === 'ACTIVE' && !emp.is_shift_active) return false;
      if (filterShift === 'OFFLINE' && emp.is_shift_active) return false;
      if (filterShift === 'SUSPICIOUS' && !(emp.is_vpn || emp.is_mock_location)) return false;
      if (filterShift === 'OUT_OF_ZONE' && !emp.out_of_zone) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hit =
          emp.name.toLowerCase().includes(q) ||
          emp.phone?.toLowerCase().includes(q) ||
          emp.national_id.toLowerCase().includes(q) ||
          emp.motorcycle_number?.toLowerCase().includes(q) ||
          emp.key_number?.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [employees, selectedBranchId, filterShift, search]);

  const stats = useMemo(() => {
    const total = employees.length;
    const withGps = employees.filter((e) => e.latitude && e.longitude).length;
    const activeShift = employees.filter((e) => e.is_shift_active).length;
    const activeWithGps = employees.filter(
      (e) => e.is_shift_active && getLocationFreshness(e, nowMs).isLiveOnline
    ).length;
    const suspiciousCount = employees.filter((e) => e.is_vpn || e.is_mock_location).length;
    const outOfZoneCount = employees.filter((e) => e.out_of_zone).length;
    return { total, withGps, activeShift, activeWithGps, suspiciousCount, outOfZoneCount };
  }, [employees, nowMs]);

  const loadDelegateRoute = useCallback(async (emp: EmployeeLocation) => {
    try {
      const routeData = await employeeApi.getRoute(emp.id, emp.active_session_id || undefined);
      if (routeData) {
        setActiveRoute({ empName: emp.name || 'المندوب', data: routeData });
      }
    } catch {}
  }, []);

  // Initialize Leaflet Map once
  useEffect(() => {
    let isMounted = true;
    async function initMap() {
      if (!mapContainerRef.current || mapInstanceRef.current) return;
      const L = (await import('leaflet')).default;
      if (!isMounted || !mapContainerRef.current) return;

      const map = L.map(mapContainerRef.current, {
        center: TAIF_CENTER,
        zoom: DEFAULT_ZOOM,
        zoomControl: false
      });

      L.control.zoom({ position: 'bottomleft' }).addTo(map);
      const initialTile = L.tileLayer(TILE_LAYERS.streets.url, {
        maxZoom: 20,
        attribution: TILE_LAYERS.streets.attribution
      }).addTo(map);

      tileLayerRef.current = initialTile;
      markersGroupRef.current = L.layerGroup().addTo(map);
      routeLayerRef.current = L.layerGroup().addTo(map);
      gatheringsLayerRef.current = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;
      setMapReady(true);

      if (typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
            userCoordsRef.current = coords;
            if (!hasAutoFocusedRef.current && mapInstanceRef.current) {
              hasAutoFocusedRef.current = true;
              mapInstanceRef.current.flyTo(coords, 14, { duration: 0.9 });
            }
          },
          () => {},
          { enableHighAccuracy: false, timeout: 5000 }
        );
      }
    }
    void initMap();
    return () => {
      isMounted = false;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Switch Map Tile Layer (Arabic Streets / Satellite Hybrid / Dark)
  useEffect(() => {
    async function switchTile() {
      if (!mapReady || !mapInstanceRef.current) return;
      const L = (await import('leaflet')).default;
      if (tileLayerRef.current) {
        mapInstanceRef.current.removeLayer(tileLayerRef.current);
      }
      const cfg = TILE_LAYERS[tileMode];
      tileLayerRef.current = L.tileLayer(cfg.url, {
        maxZoom: 20,
        attribution: cfg.attribution
      }).addTo(mapInstanceRef.current);
    }
    void switchTile();
  }, [mapReady, tileMode]);

  // Resize Leaflet smoothly when sidebar toggles
  useEffect(() => {
    if (!mapReady || !mapInstanceRef.current) return;
    const t = setTimeout(() => mapInstanceRef.current?.invalidateSize(), 220);
    return () => clearTimeout(t);
  }, [mapReady, sidebarOpen]);

  // Handle popup button clicks
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;
    const handlePopupClick = (e: MouseEvent) => {
      const routeBtn = (e.target as HTMLElement | null)?.closest<HTMLElement>(
        '[data-delegate-route]'
      );
      const routeEmpId = routeBtn?.getAttribute('data-delegate-route');
      if (routeEmpId) {
        e.preventDefault();
        const empObj = employees.find((x) => x.id === routeEmpId);
        if (empObj) void loadDelegateRoute(empObj);
        return;
      }
      const target = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-delegate-nav]');
      const path = target?.getAttribute('data-delegate-nav');
      if (path) {
        e.preventDefault();
        router.push(resolveDashboardHref(path));
      }
    };
    container.addEventListener('click', handlePopupClick);
    return () => container.removeEventListener('click', handlePopupClick);
  }, [router, employees, loadDelegateRoute]);

  // Draw Delegate Avatar Markers
  useEffect(() => {
    async function updateMarkers() {
      if (!mapReady || !mapInstanceRef.current || !markersGroupRef.current) return;
      const L = (await import('leaflet')).default;
      const group = markersGroupRef.current;
      group.clearLayers();
      markersByIdRef.current.clear();

      const validCoords: [number, number][] = [];

      filteredEmployees.forEach((emp) => {
        if (!emp.latitude || !emp.longitude) return;
        const lat = emp.latitude;
        const lng = emp.longitude;
        validCoords.push([lat, lng]);
        const style = getDelegateMarkerStyle(emp, nowMs);
        const safeAvatar = getSafeAvatarUrl(emp.personal_image, emp.name);
        const fallbackAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(emp.name)}&background=0284c7&color=ffffff&bold=true&size=128&rounded=true`;

        const customIcon = L.divIcon({
          html: buildDelegateMarkerHtml(emp, safeAvatar, fallbackAvatar, style),
          className: 'custom-delegate-icon',
          iconSize: [96, 84],
          iconAnchor: [48, 58],
          popupAnchor: [0, -58]
        });

        const marker = L.marker([lat, lng], { icon: customIcon });
        marker.bindPopup(
          buildDelegatePopupHtml(emp, lat, lng, safeAvatar, fallbackAvatar, style, nowMs),
          {
            maxWidth: 300,
            className: 'delegate-leaflet-popup'
          }
        );
        marker.on('click', () => {
          setSelectedEmpId(emp.id);
          mapInstanceRef.current?.flyTo([lat, lng], 17, { duration: 0.9 });
        });

        markersByIdRef.current.set(emp.id, marker);
        group.addLayer(marker);
      });

      if (!hasAutoFocusedRef.current && validCoords.length > 0 && mapInstanceRef.current) {
        hasAutoFocusedRef.current = true;
        if (validCoords.length === 1) {
          mapInstanceRef.current.flyTo(validCoords[0], 15, { duration: 0.9 });
        } else {
          const bounds = L.latLngBounds(validCoords);
          mapInstanceRef.current.fitBounds(bounds, { padding: [70, 70], maxZoom: 15 });
        }
      }
    }
    void updateMarkers();
  }, [mapReady, filteredEmployees, nowMs]);

  // Draw Gathering Zones
  useEffect(() => {
    async function drawGatherings() {
      if (!mapReady || !gatheringsLayerRef.current) return;
      const L = (await import('leaflet')).default;
      const layer = gatheringsLayerRef.current;
      layer.clearLayers();
      gatherings.forEach((zone) => {
        const circle = L.circle([zone.center_lat, zone.center_lng], {
          radius: zone.radius_meters || 75,
          color: '#dc2626',
          weight: 2,
          fillColor: '#f97316',
          fillOpacity: 0.22
        });
        circle.bindPopup(buildGatheringPopupHtml(zone), { maxWidth: 260 });
        layer.addLayer(circle);
      });
    }
    void drawGatherings();
  }, [mapReady, gatherings]);

  // Draw Selected Delegate Route Polyline
  useEffect(() => {
    async function drawRoute() {
      if (!mapReady || !routeLayerRef.current || !mapInstanceRef.current) return;
      const L = (await import('leaflet')).default;
      const layer = routeLayerRef.current;
      layer.clearLayers();
      if (!activeRoute || !activeRoute.data.points?.length) return;

      const latlngs = activeRoute.data.points.map((p) => [p.lat, p.lng] as [number, number]);
      const line = L.polyline(latlngs, { color: '#e15200', weight: 4.5, opacity: 0.9 });
      layer.addLayer(line);
      layer.addLayer(
        L.circleMarker(latlngs[0], {
          radius: 7,
          color: '#ffffff',
          weight: 2,
          fillColor: '#16a34a',
          fillOpacity: 1
        }).bindTooltip('نقطة بداية الشفت', { direction: 'top' })
      );
      if (latlngs.length > 1) {
        mapInstanceRef.current.fitBounds(line.getBounds(), { padding: [60, 60] });
      }
    }
    void drawRoute();
  }, [mapReady, activeRoute]);

  const handleSelectDelegate = (emp: EmployeeLocation) => {
    setSelectedEmpId(emp.id);
    if (emp.latitude && emp.longitude && mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([emp.latitude, emp.longitude], 17, { duration: 1 });
      const marker = markersByIdRef.current.get(emp.id);
      if (marker) {
        setTimeout(() => marker.openPopup(), 450);
      }
    }
  };

  const handleFocusCurrentZone = () => {
    if (!mapInstanceRef.current) return;
    if (userCoordsRef.current) {
      mapInstanceRef.current.flyTo(userCoordsRef.current, 14, { duration: 0.9 });
      return;
    }
    const firstWithGps = filteredEmployees.find((e) => e.latitude && e.longitude);
    if (firstWithGps && firstWithGps.latitude && firstWithGps.longitude) {
      mapInstanceRef.current.flyTo([firstWithGps.latitude, firstWithGps.longitude], 15, {
        duration: 0.9
      });
      return;
    }
    mapInstanceRef.current.flyTo(TAIF_CENTER, DEFAULT_ZOOM, { duration: 0.9 });
  };

  return (
    <div
      className='relative flex h-full w-full overflow-hidden rounded-[20px] border border-border/80 bg-card shadow-sm'
      dir='rtl'
    >
      {/* Dedicated Right Delegates Sidebar */}
      {sidebarOpen && (
        <DelegateMapSidebar
          employees={filteredEmployees}
          gatherings={gatherings}
          branches={branches}
          stats={stats}
          search={search}
          onSearchChange={setSearch}
          filterShift={filterShift}
          onFilterShiftChange={setFilterShift}
          selectedBranchId={selectedBranchId}
          onSelectBranchId={onSelectBranchId}
          selectedEmpId={selectedEmpId}
          onSelectDelegate={handleSelectDelegate}
          onShowRoute={(emp) => void loadDelegateRoute(emp)}
          onFocusGathering={(z) =>
            mapInstanceRef.current?.flyTo([z.center_lat, z.center_lng], 17, { duration: 1 })
          }
          onRefresh={onRefresh}
          isLoading={isLoading}
          nowMs={nowMs}
          onCollapse={() => setSidebarOpen(false)}
        />
      )}

      {/* Full Map Area */}
      <div className='relative flex-1 h-full'>
        <div ref={mapContainerRef} className='relative z-0 h-full w-full' />

        {/* Floating Top-Right Controls (Open Sidebar + Layer Switcher + Taif Center) */}
        <div className='absolute top-3 right-3 z-[1000] flex flex-wrap items-center gap-2'>
          {!sidebarOpen && (
            <button
              type='button'
              onClick={() => setSidebarOpen(true)}
              className='flex items-center gap-1.5 rounded-xl border border-border bg-background/95 px-3 py-2 text-xs font-extrabold shadow-lg backdrop-blur-md hover:bg-muted'
            >
              <PanelRightOpen className='size-4 text-primary' />
              <span>المناديب ({filteredEmployees.length})</span>
            </button>
          )}

          <div className='flex items-center gap-1 rounded-xl border border-border bg-background/95 p-1 shadow-lg backdrop-blur-md'>
            <Layers className='mx-1.5 size-3.5 text-muted-foreground' />
            {(Object.keys(TILE_LAYERS) as MapTileMode[]).map((mode) => (
              <button
                key={mode}
                type='button'
                onClick={() => setTileMode(mode)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
                  tileMode === mode
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted'
                }`}
              >
                {TILE_LAYERS[mode].label}
              </button>
            ))}
          </div>

          <button
            type='button'
            onClick={handleFocusCurrentZone}
            title='التركيز على منطقتي الحالية'
            className='flex size-9 items-center justify-center rounded-xl border border-border bg-background/95 shadow-lg backdrop-blur-md hover:bg-muted'
          >
            <Compass className='size-4 text-primary' />
          </button>

          {onRefresh && (
            <button
              type='button'
              onClick={onRefresh}
              title='تحديث'
              className='flex size-9 items-center justify-center rounded-xl border border-border bg-background/95 shadow-lg backdrop-blur-md hover:bg-muted'
            >
              <RefreshCw className={`size-4 ${isLoading ? 'animate-spin text-primary' : ''}`} />
            </button>
          )}
        </div>

        {/* Active Route Distance Banner */}
        {activeRoute && (
          <div className='absolute top-3 left-3 z-[1000] flex items-center gap-3 rounded-xl border border-orange-300 bg-background/95 px-3.5 py-2 text-xs font-bold shadow-lg backdrop-blur-md'>
            <div>
              <div className='text-foreground'>خط سير: {activeRoute.empName}</div>
              <div className='text-[11px] text-orange-600 dark:text-orange-400'>
                مسافة GPS: {activeRoute.data.gps_distance_km.toFixed(2)} كم (
                {activeRoute.data.points_count} نقطة)
              </div>
            </div>
            <button
              type='button'
              onClick={() => setActiveRoute(null)}
              className='flex size-6 items-center justify-center rounded-lg bg-muted hover:bg-muted/80'
            >
              <X className='size-3.5' />
            </button>
          </div>
        )}
      </div>

      <style jsx global>{`
        .leaflet-div-icon.custom-delegate-icon {
          background: transparent !important;
          border: none !important;
        }
      `}</style>
    </div>
  );
}
