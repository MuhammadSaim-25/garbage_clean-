import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  APIProvider,
  APILoadingStatus,
  AdvancedMarker,
  ColorScheme,
  InfoWindow,
  Map as GoogleMap,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  ArrowUpRight,
  Calendar,
  LocateFixed,
  MapPin,
  Plus,
  RotateCcw,
  Search,
  Users,
  X,
} from 'lucide-react';
import {
  CATEGORY_LIST,
  CleanupDrive,
  DISTRICT_LIST,
  KarachiDistrict,
  ReportCategory,
  ReportStatus,
  SanitationReport,
  STATUS_ORDER,
  ThemeMode,
} from '../types';
import {
  DISTRICT_LAT_LNG,
  DISTRICT_META,
  KARACHI_BOUNDS,
  KARACHI_CENTER,
  formatRelativeTime,
  formatShortDate,
  getDriveLatLng,
  getReportLatLng,
  getStatusColorClasses,
  getStatusHex,
} from '../data/seedData';

interface KarachiDistrictMapProps {
  reports: SanitationReport[];
  drives: CleanupDrive[];
  theme: ThemeMode;
  selectedDistrict: KarachiDistrict | 'All';
  onSelectDistrict: (district: KarachiDistrict | 'All') => void;
  onSelectReport: (report: SanitationReport) => void;
  onReportInDistrict: (district: KarachiDistrict) => void;
}

interface SearchedPlace {
  name: string;
  address: string;
  lat: number;
  lng: number;
}

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
const ATTRIBUTION_IDS = ['gmp_mcp_codeassist_v1_aistudio'];

function isQuotaError(err: unknown): boolean {
  const msg = String(err || '');
  return (
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('QuotaExceeded') ||
    msg.includes('429')
  );
}

function MapLoadingBanner() {
  const status = useApiLoadingStatus();

  if (
    status === APILoadingStatus.FAILED ||
    status === APILoadingStatus.AUTH_FAILURE
  ) {
    return (
      <div className="absolute inset-0 z-10 flex items-center justify-center bg-surface-muted/95 p-6 text-center">
        <div className="max-w-sm">
          <MapPin className="w-7 h-7 text-civic mx-auto mb-2" />
          <p className="text-sm font-semibold text-ink">
            Unable to load Karachi map
          </p>
          <p className="mt-1 text-xs text-ink-muted leading-relaxed">
            Please verify your network connection or Google Maps API quota and
            try refreshing the page.
          </p>
        </div>
      </div>
    );
  }

  if (status === APILoadingStatus.LOADING || status === APILoadingStatus.NOT_LOADED) {
    return (
      <div className="absolute inset-0 z-10 flex items-center justify-center bg-surface-muted/80 backdrop-blur-[1px] pointer-events-none">
        <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-md bg-surface border border-border-hairline shadow-sm text-xs font-medium text-ink">
          <span className="w-2.5 h-2.5 rounded-full bg-civic animate-pulse" />
          Loading Karachi street map…
        </div>
      </div>
    );
  }

  return null;
}

function MapCameraController({
  selectedDistrict,
  focusTrigger,
  searchedPlace,
  reports,
}: {
  selectedDistrict: KarachiDistrict | 'All';
  focusTrigger: number;
  searchedPlace: SearchedPlace | null;
  reports: SanitationReport[];
}) {
  const map = useMap();
  const lastDistrictRef = useRef<KarachiDistrict | 'All' | null>(null);
  const lastTriggerRef = useRef<number>(0);

  useEffect(() => {
    if (!map || !searchedPlace) return;
    map.panTo({ lat: searchedPlace.lat, lng: searchedPlace.lng });
    map.setZoom(15);
  }, [map, searchedPlace]);

  useEffect(() => {
    if (!map) return;
    if (
      lastDistrictRef.current === selectedDistrict &&
      lastTriggerRef.current === focusTrigger
    ) {
      return;
    }
    lastDistrictRef.current = selectedDistrict;
    lastTriggerRef.current = focusTrigger;

    if (selectedDistrict === 'All') {
      const bounds = new google.maps.LatLngBounds(
        { lat: KARACHI_BOUNDS.south + 0.04, lng: KARACHI_BOUNDS.west + 0.08 },
        { lat: 25.0, lng: 67.26 }
      );
      map.fitBounds(bounds, 40);
      return;
    }

    const districtReports = reports.filter((r) => r.district === selectedDistrict);
    if (districtReports.length >= 2) {
      const bounds = new google.maps.LatLngBounds();
      districtReports.forEach((r) => bounds.extend(getReportLatLng(r)));
      map.fitBounds(bounds, 70);
      const listener = google.maps.event.addListenerOnce(map, 'idle', () => {
        const z = map.getZoom();
        if (typeof z === 'number' && z > 15) map.setZoom(15);
      });
      return () => google.maps.event.removeListener(listener);
    }

    const target = DISTRICT_LAT_LNG[selectedDistrict];
    map.panTo({ lat: target.lat, lng: target.lng });
    map.setZoom(target.zoom);
  }, [map, selectedDistrict, focusTrigger, reports]);

  return null;
}

function KarachiPlaceSearch({
  isDark,
  onSelectPlace,
  onClear,
  hasPlace,
}: {
  isDark: boolean;
  onSelectPlace: (place: SearchedPlace) => void;
  onClear: () => void;
  hasPlace: boolean;
}) {
  const placesLibrary = useMapsLibrary('places');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const onSelectRef = useRef(onSelectPlace);
  onSelectRef.current = onSelectPlace;
  const [searchError, setSearchError] = useState<string | null>(null);

  useEffect(() => {
    if (!placesLibrary || !containerRef.current) return;
    const container = containerRef.current;
    let element: google.maps.places.PlaceAutocompleteElement | null = null;
    let disposed = false;

    try {
      element = new placesLibrary.PlaceAutocompleteElement({
        locationRestriction: KARACHI_BOUNDS,
        includedRegionCodes: ['pk'],
      });
      element.setAttribute(
        'internal-usage-attribution-ids',
        'gmp_mcp_codeassist_v1_aistudio'
      );
      element.placeholder = 'Search any Karachi street, block, or area…';
      element.style.width = '100%';
      element.style.colorScheme = isDark ? 'dark' : 'light';

      const handleSelect = async (event: Event) => {
        const customEvent = event as unknown as {
          placePrediction?: {
            toPlace: () => google.maps.places.Place;
          };
        };
        if (!customEvent.placePrediction) return;
        try {
          setSearchError(null);
          const place = customEvent.placePrediction.toPlace();
          await place.fetchFields({
            fields: ['displayName', 'formattedAddress', 'location'],
          });
          if (disposed || !place.location) return;
          onSelectRef.current({
            name: place.displayName || 'Selected location',
            address: place.formattedAddress || 'Karachi, Pakistan',
            lat: place.location.lat(),
            lng: place.location.lng(),
          });
        } catch (err) {
          if (isQuotaError(err)) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          }
          setSearchError('Could not load location details. Please try again.');
        }
      };

      element.addEventListener('gmp-select', handleSelect);
      container.replaceChildren(element);

      return () => {
        disposed = true;
        if (element) {
          element.removeEventListener('gmp-select', handleSelect);
        }
        container.replaceChildren();
      };
    } catch {
      setSearchError('Area search is temporarily unavailable.');
    }
  }, [placesLibrary, isDark]);

  return (
    <div className="flex-1 min-w-[220px] max-w-md">
      <div className="flex items-center gap-2">
        <div className="relative flex-1 min-w-0 flex items-center">
          <Search className="w-3.5 h-3.5 text-ink-subtle absolute left-2.5 pointer-events-none z-10" />
          <div
            ref={containerRef}
            className="w-full min-h-[38px] rounded-md border border-border-hairline bg-surface pl-7 pr-1 overflow-hidden flex items-center text-sm"
            aria-label="Search Karachi location"
          />
        </div>
        {hasPlace && (
          <button
            type="button"
            onClick={onClear}
            title="Clear searched pin"
            aria-label="Clear searched pin"
            className="h-9 w-9 inline-flex items-center justify-center rounded-md border border-border-hairline bg-surface text-ink-muted hover:text-ink cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
      {searchError && (
        <p className="mt-1 text-[11px] text-[#B91C1C] dark:text-[#F87171]">
          {searchError}
        </p>
      )}
    </div>
  );
}

function ReportPin({
  report,
  isActive,
  isDimmed,
  onOpen,
  onClose,
  onViewDetails,
}: {
  report: SanitationReport;
  isActive: boolean;
  isDimmed: boolean;
  onOpen: (id: string) => void;
  onClose: () => void;
  onViewDetails: (report: SanitationReport) => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const position = useMemo(() => getReportLatLng(report), [report]);
  const color = getStatusHex(report.status);
  const statusStyle = getStatusColorClasses(report.status);

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={position}
        title={`${report.id}: ${report.title} (${report.status})`}
        onClick={() => onOpen(report.id)}
        zIndex={isActive ? 50 : isDimmed ? 1 : 20}
      >
        <div
          className="transition-transform duration-150 hover:scale-125 cursor-pointer"
          style={{
            opacity: isDimmed ? 0.45 : 1,
            transform: isActive ? 'scale(1.25)' : 'scale(1)',
          }}
        >
          {report.status === ReportStatus.Reported && (
            <div
              className="w-5 h-5 rounded-full flex items-center justify-center shadow-md"
              style={{
                backgroundColor: color,
                border: '2.5px solid #FFFFFF',
              }}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-white" />
            </div>
          )}
          {report.status === ReportStatus.Verified && (
            <div
              className="w-4 h-4 rotate-45 shadow-md"
              style={{
                backgroundColor: color,
                border: '2.5px solid #FFFFFF',
              }}
            />
          )}
          {report.status === ReportStatus.Dispatched && (
            <div
              className="w-4 h-4 rounded-[3px] shadow-md"
              style={{
                backgroundColor: color,
                border: '2.5px solid #FFFFFF',
              }}
            />
          )}
          {report.status === ReportStatus.Resolved && (
            <div
              className="w-5 h-5 rounded-full flex items-center justify-center shadow-md"
              style={{
                backgroundColor: color,
                border: '2.5px solid #FFFFFF',
              }}
            >
              <svg
                width="10"
                height="10"
                viewBox="0 0 12 12"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M2.5 6.2L4.9 8.6L9.5 3.6"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          )}
        </div>
      </AdvancedMarker>

      {isActive && marker && (
        <InfoWindow anchor={marker} maxWidth={270} onCloseClick={onClose}>
          <div className="p-0.5 text-[#18181B] font-sans">
            {report.imageUrl && (
              <img
                src={report.imageUrl}
                alt={report.imageAlt || report.title}
                className="w-full h-24 object-cover rounded mb-2"
              />
            )}
            <div className="flex items-center justify-between gap-2 text-[11px] mb-1">
              <span className="font-mono font-semibold text-[#18181B]">
                {report.id}
              </span>
              <span className={`font-semibold ${statusStyle.text}`}>
                {report.status}
              </span>
            </div>
            <p className="text-[13px] font-bold leading-snug text-[#18181B]">
              {report.title}
            </p>
            <p className="mt-1 text-[11px] text-[#52525B]">
              {report.neighborhood}, {report.district} · {report.upvotes} upvotes
            </p>
            <button
              type="button"
              onClick={() => onViewDetails(report)}
              className="mt-2.5 w-full inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded text-xs font-semibold text-white bg-[#C2410C] hover:bg-[#9A3412] transition-colors cursor-pointer"
            >
              View full report
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

function DrivePin({
  drive,
  isActive,
  onOpen,
  onClose,
}: {
  drive: CleanupDrive;
  isActive: boolean;
  onOpen: (id: string) => void;
  onClose: () => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const position = useMemo(() => getDriveLatLng(drive), [drive]);

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={position}
        title={`Cleanup Drive: ${drive.title}`}
        onClick={() => onOpen(drive.id)}
        zIndex={isActive ? 45 : 15}
      >
        <div
          className="px-2 py-1 rounded-full bg-[#0F766E] text-white text-[10px] font-bold shadow-md border-2 border-white flex items-center gap-1 cursor-pointer transition-transform hover:scale-110"
          style={{ transform: isActive ? 'scale(1.15)' : 'scale(1)' }}
        >
          <Users className="w-3 h-3" />
          Drive
        </div>
      </AdvancedMarker>

      {isActive && marker && (
        <InfoWindow anchor={marker} maxWidth={260} onCloseClick={onClose}>
          <div className="p-0.5 text-[#18181B] font-sans">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#0F766E] mb-1">
              Community Cleanup Drive
            </div>
            <p className="text-[13px] font-bold leading-snug text-[#18181B]">
              {drive.title}
            </p>
            <p className="mt-1 text-[11px] text-[#52525B]">{drive.location}</p>
            <div className="mt-2 flex items-center gap-3 text-[11px] text-[#52525B]">
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3 h-3 text-[#0F766E]" />
                {formatShortDate(drive.date)}
              </span>
              <span className="inline-flex items-center gap-1">
                <Users className="w-3 h-3 text-[#0F766E]" />
                {drive.volunteersCount}/{drive.targetVolunteers}
              </span>
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

function SearchResultPin({
  place,
  onClose,
}: {
  place: SearchedPlace;
  onClose: () => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [open, setOpen] = useState(true);

  useEffect(() => {
    setOpen(true);
  }, [place]);

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: place.lat, lng: place.lng }}
        title={place.name}
        onClick={() => setOpen(true)}
        zIndex={60}
      >
        <div className="w-7 h-7 rounded-full bg-[#C2410C] border-2 border-white shadow-lg flex items-center justify-center text-white">
          <MapPin className="w-4 h-4" />
        </div>
      </AdvancedMarker>
      {open && marker && (
        <InfoWindow anchor={marker} maxWidth={250} onCloseClick={() => setOpen(false)}>
          <div className="p-0.5 text-[#18181B] font-sans">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#C2410C]">
              Searched Location
            </p>
            <p className="mt-0.5 text-[13px] font-bold leading-snug">
              {place.name}
            </p>
            <p className="mt-1 text-[11px] text-[#52525B]">{place.address}</p>
            <button
              type="button"
              onClick={onClose}
              className="mt-2 text-[11px] font-semibold text-[#52525B] hover:text-[#18181B] underline cursor-pointer"
            >
              Remove pin
            </button>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

export function KarachiDistrictMap({
  reports,
  drives,
  theme,
  selectedDistrict,
  onSelectDistrict,
  onSelectReport,
  onReportInDistrict,
}: KarachiDistrictMapProps) {
  const [statusFilter, setStatusFilter] = useState<ReportStatus | 'All'>('All');
  const [categoryFilter, setCategoryFilter] = useState<ReportCategory | 'All'>('All');
  const [showDrives, setShowDrives] = useState(true);
  const [activeMarker, setActiveMarker] = useState<{
    type: 'report' | 'drive';
    id: string;
  } | null>(null);
  const [searchedPlace, setSearchedPlace] = useState<SearchedPlace | null>(null);
  const [focusTrigger, setFocusTrigger] = useState(0);

  const isDark = theme === 'dark';

  const mapVisibleReports = useMemo(() => {
    return reports.filter((r) => {
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (categoryFilter !== 'All' && r.category !== categoryFilter) return false;
      return true;
    });
  }, [reports, statusFilter, categoryFilter]);

  const filteredReports = useMemo(() => {
    return mapVisibleReports.filter((r) => {
      if (selectedDistrict !== 'All' && r.district !== selectedDistrict) {
        return false;
      }
      return true;
    });
  }, [mapVisibleReports, selectedDistrict]);

  const visibleDrives = useMemo(() => {
    if (!showDrives) return [];
    if (selectedDistrict === 'All') return drives;
    return drives.filter((d) => d.district === selectedDistrict);
  }, [drives, showDrives, selectedDistrict]);

  const districtStats = useMemo(() => {
    const scope =
      selectedDistrict === 'All'
        ? reports
        : reports.filter((r) => r.district === selectedDistrict);
    const total = scope.length;
    const open = scope.filter((r) => r.status !== ReportStatus.Resolved).length;
    const resolved = scope.filter((r) => r.status === ReportStatus.Resolved).length;
    return { total, open, resolved };
  }, [reports, selectedDistrict]);

  const hasFilters =
    statusFilter !== 'All' ||
    categoryFilter !== 'All' ||
    selectedDistrict !== 'All' ||
    Boolean(searchedPlace);

  const handleSelectDistrict = useCallback(
    (district: KarachiDistrict | 'All') => {
      setActiveMarker(null);
      onSelectDistrict(district);
      setFocusTrigger((n) => n + 1);
    },
    [onSelectDistrict]
  );

  const handleFitFullKarachi = () => {
    setActiveMarker(null);
    setSearchedPlace(null);
    onSelectDistrict('All');
    setFocusTrigger((n) => n + 1);
  };

  return (
    <section className="max-w-[1240px] mx-auto px-5 sm:px-8 py-8 sm:py-10">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-border-hairline">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-ink balance-text">
            Full Karachi Map
          </h1>
          <p className="mt-2 text-base text-ink-muted max-w-2xl leading-relaxed">
            Explore the complete street map of Karachi — from Hawksbay and
            Keamari to Clifton, Saddar, Gulshan, Orangi, Korangi, and Malir.
            Zoom, switch to Satellite view, search any area, or inspect live
            sanitation reports and cleanup drives.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) =>
              setCategoryFilter(e.target.value as ReportCategory | 'All')
            }
            className="h-10 px-3 text-sm bg-surface border border-border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-civic"
          >
            <option value="All">All categories</option>
            {CATEGORY_LIST.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowDrives((v) => !v)}
            aria-pressed={showDrives}
            className={`inline-flex items-center gap-1.5 h-10 px-3 text-xs font-semibold rounded-md border cursor-pointer transition-colors ${
              showDrives
                ? 'bg-[#0F766E] text-white border-[#0F766E]'
                : 'bg-surface text-ink-muted border-border-hairline hover:text-ink'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Drives ({drives.length})
          </button>

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setStatusFilter('All');
                setCategoryFilter('All');
                setSearchedPlace(null);
                handleSelectDistrict('All');
              }}
              className="inline-flex items-center gap-1.5 h-10 px-3 text-sm text-ink-muted hover:text-ink bg-surface border border-border-hairline rounded-md cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Status Filter + Legend */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div
          role="group"
          aria-label="Filter reports by status"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-surface-muted border border-border-hairline rounded-lg"
        >
          {(['All', ...STATUS_ORDER] as const).map((st) => {
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setStatusFilter(st);
                  setActiveMarker(null);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {st}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626]" />
            Reported
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rotate-45 bg-[#D97706] inline-block" />
            Verified
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-[2px] bg-[#2563EB]" />
            Dispatched
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#16A34A]" />
            Resolved
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#0F766E]" />
            Cleanup Drive
          </span>
        </div>
      </div>

      {/* Main Map + Side Panel */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 bg-surface border border-border-hairline rounded-lg overflow-hidden flex flex-col">
          {MAPS_API_KEY ? (
            <APIProvider
              apiKey={MAPS_API_KEY}
              libraries={['places', 'marker']}
              language="en"
              region="PK"
            >
              {/* Map Top Toolbar with Karachi Search */}
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-border-hairline/70 bg-surface-muted/50">
                <KarachiPlaceSearch
                  isDark={isDark}
                  hasPlace={Boolean(searchedPlace)}
                  onSelectPlace={(p) => {
                    setActiveMarker(null);
                    setSearchedPlace(p);
                  }}
                  onClear={() => setSearchedPlace(null)}
                />
                <div className="flex items-center gap-2 text-xs text-ink-muted">
                  <span className="font-mono tabular-nums">
                    {mapVisibleReports.length}{' '}
                    {mapVisibleReports.length === 1 ? 'report' : 'reports'}
                  </span>
                  <button
                    type="button"
                    onClick={handleFitFullKarachi}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-ink bg-surface border border-border-hairline rounded-md hover:border-civic hover:text-civic cursor-pointer transition-colors whitespace-nowrap"
                  >
                    <LocateFixed className="w-3.5 h-3.5" />
                    Fit Full Karachi
                  </button>
                </div>
              </div>

              {/* Interactive Google Map Canvas */}
              <div className="relative w-full h-[460px] sm:h-[560px] bg-surface-muted">
                <GoogleMap
                  mapId="DEMO_MAP_ID"
                  defaultCenter={KARACHI_CENTER}
                  defaultZoom={11}
                  minZoom={10}
                  maxZoom={20}
                  gestureHandling="greedy"
                  mapTypeControl={true}
                  fullscreenControl={true}
                  streetViewControl={true}
                  zoomControl={true}
                  scaleControl={true}
                  colorScheme={isDark ? ColorScheme.DARK : ColorScheme.LIGHT}
                  internalUsageAttributionIds={ATTRIBUTION_IDS}
                  className="w-full h-full"
                  onClick={() => setActiveMarker(null)}
                >
                  <MapCameraController
                    selectedDistrict={selectedDistrict}
                    focusTrigger={focusTrigger}
                    searchedPlace={searchedPlace}
                    reports={reports}
                  />

                  {mapVisibleReports.map((report) => {
                    const isDimmed =
                      selectedDistrict !== 'All' &&
                      report.district !== selectedDistrict;
                    return (
                      <ReportPin
                        key={report.id}
                        report={report}
                        isActive={
                          activeMarker?.type === 'report' &&
                          activeMarker.id === report.id
                        }
                        isDimmed={isDimmed}
                        onOpen={(id) => setActiveMarker({ type: 'report', id })}
                        onClose={() => setActiveMarker(null)}
                        onViewDetails={onSelectReport}
                      />
                    );
                  })}

                  {visibleDrives.map((drive) => (
                    <DrivePin
                      key={drive.id}
                      drive={drive}
                      isActive={
                        activeMarker?.type === 'drive' &&
                        activeMarker.id === drive.id
                      }
                      onOpen={(id) => setActiveMarker({ type: 'drive', id })}
                      onClose={() => setActiveMarker(null)}
                    />
                  ))}

                  {searchedPlace && (
                    <SearchResultPin
                      place={searchedPlace}
                      onClose={() => setSearchedPlace(null)}
                    />
                  )}
                </GoogleMap>
                <MapLoadingBanner />
              </div>
            </APIProvider>
          ) : (
            <>
              <div className="flex items-center justify-between px-4 py-3 border-b border-border-hairline/70 bg-surface-muted/50 text-xs text-ink-muted">
                <span className="font-medium text-ink">All Karachi Map</span>
                <span className="font-mono tabular-nums">
                  {mapVisibleReports.length} reports
                </span>
              </div>
              <div className="w-full h-[460px] sm:h-[560px] bg-surface-muted flex items-center justify-center p-6 text-center">
                <div className="max-w-sm">
                  <MapPin className="w-8 h-8 text-civic mx-auto mb-2" />
                  <p className="text-sm font-semibold text-ink">
                    Google Maps API key not configured
                  </p>
                  <p className="mt-1 text-xs text-ink-muted leading-relaxed">
                    Please complete Google Maps setup in AI Studio to load the
                    interactive street map of Karachi.
                  </p>
                </div>
              </div>
            </>
          )}

          {/* District Quick-Jump Bar */}
          <div className="px-4 py-3 bg-surface-muted border-t border-border-hairline flex items-center gap-1.5 overflow-x-auto">
            <button
              type="button"
              onClick={() => handleSelectDistrict('All')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                selectedDistrict === 'All'
                  ? 'bg-ink text-canvas'
                  : 'text-ink-muted hover:bg-surface hover:text-ink'
              }`}
            >
              All Karachi
            </button>
            {DISTRICT_LIST.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => handleSelectDistrict(d)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  selectedDistrict === d
                    ? 'bg-civic text-white dark:text-[#101013]'
                    : 'text-ink-muted hover:bg-surface hover:text-ink'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        {/* Side Panel */}
        <aside className="lg:col-span-4 bg-surface border border-border-hairline rounded-lg flex flex-col max-h-[690px]">
          <div className="p-5 border-b border-border-hairline/70">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-ink">
                  {selectedDistrict === 'All'
                    ? 'All Karachi Districts'
                    : `District ${selectedDistrict}`}
                </h2>
                <p className="mt-1 text-xs text-ink-subtle leading-relaxed">
                  {selectedDistrict === 'All'
                    ? 'Zoom into any Karachi area or pick a district below to filter reports.'
                    : DISTRICT_META[selectedDistrict].neighborhoods}
                </p>
              </div>
              {selectedDistrict !== 'All' && (
                <button
                  type="button"
                  onClick={() => onReportInDistrict(selectedDistrict)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-civic bg-civic-soft hover:opacity-90 rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-opacity"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Report
                </button>
              )}
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 pt-3 border-t border-border-hairline/70">
              <div>
                <div className="text-[11px] text-ink-subtle">Total</div>
                <div className="mt-0.5 text-lg font-semibold font-mono tabular-nums text-ink">
                  {districtStats.total}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-ink-subtle">Active</div>
                <div className="mt-0.5 text-lg font-semibold font-mono tabular-nums text-[#B45309] dark:text-[#FBBF24]">
                  {districtStats.open}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-ink-subtle">Resolved</div>
                <div className="mt-0.5 text-lg font-semibold font-mono tabular-nums text-civic">
                  {districtStats.resolved}
                </div>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-border-hairline/70">
            {filteredReports.length === 0 ? (
              <div className="p-8 text-center">
                <MapPin className="w-6 h-6 text-ink-subtle mx-auto mb-2" />
                <p className="text-sm font-medium text-ink">
                  No reports match this view
                </p>
                <p className="mt-1 text-xs text-ink-subtle">
                  Try clearing filters or submit a new report for this area.
                </p>
              </div>
            ) : (
              filteredReports.map((report) => {
                const statusStyle = getStatusColorClasses(report.status);
                const isSelected =
                  activeMarker?.type === 'report' &&
                  activeMarker.id === report.id;
                return (
                  <button
                    key={report.id}
                    type="button"
                    onClick={() => {
                      setActiveMarker({ type: 'report', id: report.id });
                      onSelectReport(report);
                    }}
                    className={`w-full text-left p-4 transition-colors cursor-pointer group ${
                      isSelected
                        ? 'bg-civic-soft/60'
                        : 'hover:bg-surface-muted/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-ink-subtle">
                      <span>
                        <span className="font-mono text-ink">{report.id}</span> ·{' '}
                        {report.category}
                      </span>
                      <span className={`font-medium ${statusStyle.text}`}>
                        {report.status}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-sm font-semibold text-ink leading-snug group-hover:text-civic transition-colors">
                      {report.title}
                    </h3>
                    <div className="mt-2 flex items-center justify-between text-xs text-ink-subtle">
                      <span className="truncate">
                        {report.neighborhood} ·{' '}
                        {formatRelativeTime(report.createdAt)}
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 shrink-0 opacity-0 group-hover:opacity-100 text-civic transition-opacity" />
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
