'use client';

import React, { useEffect, useRef, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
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
  getSafeAvatarUrl
} from '@/components/aams/delegate-map-html';
import {
  DelegateMapBottomStrip,
  DelegateMapTopBar,
  type DelegateShiftFilter
} from '@/components/aams/delegate-map-controls';

export { getSafeAvatarUrl };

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
  const markersGroupRef = useRef<any>(null);
  const routeLayerRef = useRef<any>(null);
  const gatheringsLayerRef = useRef<any>(null);

  const [search, setSearch] = useState('');
  const [filterShift, setFilterShift] = useState<DelegateShiftFilter>('ALL');
  const [filterHasGps] = useState<'ALL' | 'WITH_GPS'>('ALL');
  const [selectedEmpId, setSelectedEmpId] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [refreshCountdown, setRefreshCountdown] = useState(25);
  const [mapReady, setMapReady] = useState(false);
  const [activeRoute, setActiveRoute] = useState<{
    empName: string;
    data: ShiftRouteResponse;
  } | null>(null);

  // Filter employees
  const filteredEmployees = useMemo(() => {
    return employees.filter((emp) => {
      if (selectedBranchId && emp.branch_id !== selectedBranchId) return false;
      if (filterShift === 'ACTIVE' && !emp.is_shift_active) return false;
      if (filterShift === 'OFFLINE' && emp.is_shift_active) return false;
      if (filterShift === 'SUSPICIOUS' && !(emp.is_vpn || emp.is_mock_location)) return false;
      if (filterShift === 'OUT_OF_ZONE' && !emp.out_of_zone) return false;
      if (filterHasGps === 'WITH_GPS' && (!emp.latitude || !emp.longitude)) return false;

      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const matchesName = emp.name.toLowerCase().includes(q);
        const matchesPhone = emp.phone?.toLowerCase().includes(q);
        const matchesNid = emp.national_id.toLowerCase().includes(q);
        const matchesMotor = emp.motorcycle_number?.toLowerCase().includes(q);
        const matchesKey = emp.key_number?.toLowerCase().includes(q);
        if (!matchesName && !matchesPhone && !matchesNid && !matchesMotor && !matchesKey) {
          return false;
        }
      }
      return true;
    });
  }, [employees, selectedBranchId, filterShift, filterHasGps, search]);

  const stats = useMemo(() => {
    const total = employees.length;
    const withGps = employees.filter((e) => e.latitude && e.longitude).length;
    const activeShift = employees.filter((e) => e.is_shift_active).length;
    const activeWithGps = employees.filter(
      (e) => e.is_shift_active && e.latitude && e.longitude
    ).length;
    const suspiciousCount = employees.filter((e) => e.is_vpn || e.is_mock_location).length;
    const outOfZoneCount = employees.filter((e) => e.out_of_zone).length;

    return { total, withGps, activeShift, activeWithGps, suspiciousCount, outOfZoneCount };
  }, [employees]);

  // Auto-refresh timer
  useEffect(() => {
    if (!autoRefresh || !onRefresh) return;
    const interval = setInterval(() => {
      setRefreshCountdown((prev) => {
        if (prev <= 1) {
          onRefresh();
          return 25;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [autoRefresh, onRefresh]);

  // Initialize Map once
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

      L.control.zoom({ position: 'bottomright' }).addTo(map);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(map);

      const markersGroup = L.layerGroup().addTo(map);
      const routeLayer = L.layerGroup().addTo(map);
      const gatheringsLayer = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;
      markersGroupRef.current = markersGroup;
      routeLayerRef.current = routeLayer;
      gatheringsLayerRef.current = gatheringsLayer;
      setMapReady(true);
    }

    initMap();

    return () => {
      isMounted = false;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        markersGroupRef.current = null;
      }
    };
  }, []);

  // Handle clean client-side navigation from Leaflet popup buttons without exposing raw <a> href preview bars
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
        void employeeApi
          .getRoute(routeEmpId, empObj?.active_session_id || undefined)
          .then((routeData) => {
            if (routeData) {
              setActiveRoute({ empName: empObj?.name || 'المندوب', data: routeData });
            }
          })
          .catch(() => {});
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
  }, [router, employees]);

  // Draw Gathering Zones (clusters of 3+ active delegates)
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

  // Draw Selected Delegate Shift Route Polyline
  useEffect(() => {
    async function drawRoute() {
      if (!mapReady || !routeLayerRef.current || !mapInstanceRef.current) return;
      const L = (await import('leaflet')).default;
      const layer = routeLayerRef.current;
      layer.clearLayers();
      if (!activeRoute || !activeRoute.data.points?.length) return;

      const latlngs = activeRoute.data.points.map((p) => [p.lat, p.lng] as [number, number]);
      const line = L.polyline(latlngs, {
        color: '#e15200',
        weight: 4.5,
        opacity: 0.88
      });
      layer.addLayer(line);

      const startPt = latlngs[0];
      const startMarker = L.circleMarker(startPt, {
        radius: 7,
        color: '#ffffff',
        weight: 2,
        fillColor: '#16a34a',
        fillOpacity: 1
      }).bindTooltip('نقطة بداية الشفت', { direction: 'top' });
      layer.addLayer(startMarker);

      if (latlngs.length > 1) {
        mapInstanceRef.current.fitBounds(line.getBounds(), { padding: [60, 60] });
      }
    }
    void drawRoute();
  }, [mapReady, activeRoute]);

  // Update Markers when filteredEmployees changes
  useEffect(() => {
    async function updateMarkers() {
      if (!mapInstanceRef.current || !markersGroupRef.current) return;
      const L = (await import('leaflet')).default;

      const markersGroup = markersGroupRef.current;
      markersGroup.clearLayers();

      const validCoords: [number, number][] = [];

      filteredEmployees.forEach((emp) => {
        if (!emp.latitude || !emp.longitude) return;

        const lat = emp.latitude;
        const lng = emp.longitude;
        validCoords.push([lat, lng]);

        const style = getDelegateMarkerStyle(emp);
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
        marker.bindPopup(buildDelegatePopupHtml(emp, lat, lng, safeAvatar, fallbackAvatar, style), {
          maxWidth: 300,
          className: 'delegate-leaflet-popup'
        });

        marker.on('click', () => {
          setSelectedEmpId(emp.id);
          if (mapInstanceRef.current) {
            mapInstanceRef.current.flyTo([lat, lng], 18, { duration: 1.0 });
          }
        });

        markersGroup.addLayer(marker);
      });

      if (validCoords.length > 0 && selectedEmpId) {
        const found = filteredEmployees.find((e) => e.id === selectedEmpId);
        if (found && found.latitude && found.longitude) {
          mapInstanceRef.current.flyTo([found.latitude, found.longitude], 16, { duration: 1.2 });
        }
      }
    }

    if (mapReady) {
      updateMarkers();
    }
  }, [mapReady, filteredEmployees, selectedEmpId]);

  const handleCenterOnTaif = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo(TAIF_CENTER, DEFAULT_ZOOM, { duration: 1 });
    }
  };

  const handleSelectDelegate = (emp: EmployeeLocation) => {
    setSelectedEmpId(emp.id);
    if (emp.latitude && emp.longitude && mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([emp.latitude, emp.longitude], 16, { duration: 1.2 });
    }
  };

  return (
    <div
      className='relative w-full h-[calc(100vh-140px)] min-h-[580px] rounded-2xl overflow-hidden border border-border shadow-md bg-card flex flex-col'
      dir='rtl'
    >
      <DelegateMapTopBar
        search={search}
        onSearchChange={setSearch}
        filterShift={filterShift}
        onFilterShiftChange={setFilterShift}
        stats={stats}
        branches={branches}
        selectedBranchId={selectedBranchId}
        onSelectBranchId={onSelectBranchId}
        onCenterOnTaif={handleCenterOnTaif}
        onRefresh={onRefresh}
        isLoading={isLoading}
        autoRefresh={autoRefresh}
        onToggleAutoRefresh={() => setAutoRefresh((prev) => !prev)}
        refreshCountdown={refreshCountdown}
      />

      {/* Main Map Canvas */}
      <div ref={mapContainerRef} className='w-full flex-1 z-0 relative' />

      {/* Active Route & Gatherings Floating Banner */}
      {(activeRoute || gatherings.length > 0) && (
        <div className='absolute top-20 left-3 z-[1000] flex flex-col gap-2 max-w-xs'>
          {gatherings.length > 0 && (
            <button
              type='button'
              onClick={() => {
                const z = gatherings[0];
                if (z && mapInstanceRef.current) {
                  mapInstanceRef.current.flyTo([z.center_lat, z.center_lng], 17, { duration: 1 });
                }
              }}
              className='flex items-center gap-2 rounded-xl border border-red-300 bg-red-50/95 px-3 py-2 text-xs font-extrabold text-red-700 shadow-lg backdrop-blur-md dark:border-red-800 dark:bg-red-950/90 dark:text-red-300'
            >
              <span className='size-2.5 rounded-full bg-red-600 animate-ping' />
              <span>رصد {gatherings.length} تجمع نشط — اضغط للعرض</span>
            </button>
          )}
          {activeRoute && (
            <div className='flex items-center justify-between gap-3 rounded-xl border border-orange-300 bg-background/95 px-3.5 py-2 text-xs font-bold shadow-lg backdrop-blur-md'>
              <div className='min-w-0'>
                <div className='truncate text-foreground'>خط سير: {activeRoute.empName}</div>
                <div className='text-[11px] text-orange-600 dark:text-orange-400'>
                  مسافة GPS: {activeRoute.data.gps_distance_km.toFixed(2)} كم (
                  {activeRoute.data.points_count} نقطة)
                </div>
              </div>
              <button
                type='button'
                onClick={() => setActiveRoute(null)}
                className='rounded-lg bg-muted px-2 py-1 text-[11px] font-bold hover:bg-muted/80'
              >
                إغلاق
              </button>
            </div>
          )}
        </div>
      )}

      <DelegateMapBottomStrip
        stats={stats}
        filteredEmployees={filteredEmployees}
        selectedEmpId={selectedEmpId}
        onSelectDelegate={handleSelectDelegate}
      />

      <style jsx global>{`
        .leaflet-div-icon.custom-delegate-icon {
          background: transparent !important;
          border: none !important;
        }
      `}</style>
    </div>
  );
}
