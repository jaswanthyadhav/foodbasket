import React, { useEffect, useRef, useState } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { ExternalLink, MapPin, Navigation } from 'lucide-react';
import { useStore } from '../context/StoreContext';

const PUTTUR_DEFAULT_CENTER = { lat: 13.441, lng: 79.55 };

interface ResolvedStorePlace {
  name: string;
  address: string;
  position: { lat: number; lng: number };
}

const StoreMapInner: React.FC<{ storeName: string; storeAddress: string }> = ({
  storeName,
  storeAddress,
}) => {
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const [resolved, setResolved] = useState<ResolvedStorePlace>({
    name: storeName,
    address: storeAddress,
    position: PUTTUR_DEFAULT_CENTER,
  });
  const [infoOpen, setInfoOpen] = useState(true);
  const lastQueryRef = useRef<string>('');
  const inFlightRef = useRef<{ key: string; promise: Promise<void> } | null>(null);

  const queryKey = `${storeName}|${storeAddress}`;

  useEffect(() => {
    if (!placesLib) return;
    if (lastQueryRef.current === queryKey) return;
    if (inFlightRef.current?.key === queryKey) return;

    let cancelled = false;
    const run = async () => {
      try {
        const { places } = await placesLib.Place.searchByText({
          textQuery: `${storeName}, ${storeAddress}`,
          fields: ['displayName', 'formattedAddress', 'location'],
          region: 'IN',
          language: 'en',
          maxResultCount: 1,
        });
        if (!cancelled) {
          lastQueryRef.current = queryKey;
          const first = places?.[0];
          if (first?.location) {
            const nextPos = {
              lat: first.location.lat(),
              lng: first.location.lng(),
            };
            setResolved({
              name: first.displayName || storeName,
              address: first.formattedAddress || storeAddress,
              position: nextPos,
            });
            map?.panTo(nextPos);
          }
        }
      } catch (err) {
        if (!cancelled) {
          lastQueryRef.current = queryKey;
          const msg = err instanceof Error ? err.message : String(err);
          if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('OVER_QUERY_LIMIT') || msg.includes('429')) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          }
        }
      } finally {
        if (inFlightRef.current?.key === queryKey) {
          inFlightRef.current = null;
        }
      }
    };

    const promise = run();
    inFlightRef.current = { key: queryKey, promise };
    return () => {
      cancelled = true;
    };
  }, [placesLib, map, queryKey, storeName, storeAddress]);

  return (
    <div className="w-full h-[360px] sm:h-[400px] rounded-2xl overflow-hidden border border-[#DCE7F3] shadow-sm">
      <GoogleMap
        mapId="DEMO_MAP_ID"
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        defaultCenter={PUTTUR_DEFAULT_CENTER}
        defaultZoom={16}
        gestureHandling="cooperative"
        disableDefaultUI={false}
        style={{ width: '100%', height: '100%' }}
      >
        <AdvancedMarker
          position={resolved.position}
          title={resolved.name}
          onClick={() => setInfoOpen((v) => !v)}
        >
          <Pin background="#0284C7" borderColor="#075985" glyphColor="#FFFFFF" />
        </AdvancedMarker>

        {infoOpen && (
          <InfoWindow
            position={resolved.position}
            onCloseClick={() => setInfoOpen(false)}
          >
            <div className="p-1 max-w-[220px]">
              <p className="font-display font-bold text-sm text-[#0C1E35]">{resolved.name}</p>
              <p className="mt-0.5 text-xs text-[#425466] leading-snug">{resolved.address}</p>
            </div>
          </InfoWindow>
        )}
      </GoogleMap>
    </div>
  );
};

export const StoreMap: React.FC = () => {
  const { storeSettings } = useStore();
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${storeSettings.storeName}, ${storeSettings.address}`,
  )}`;

  if (!apiKey || apiKey === 'MY_GOOGLE_MAPS_API_KEY') {
    return (
      <div className="w-full h-[360px] rounded-2xl border border-[#DCE7F3] bg-[#F4F8FC] flex flex-col items-center justify-center p-6 text-center">
        <MapPin className="w-8 h-8 text-[#0284C7] mb-3" />
        <p className="font-display text-lg font-bold text-[#0C1E35]">{storeSettings.storeName}</p>
        <p className="mt-1 text-sm text-[#425466] max-w-sm">{storeSettings.address}</p>
        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-xl transition-colors"
        >
          <Navigation className="w-4 h-4" />
          <span>Open in Google Maps</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <APIProvider apiKey={apiKey} region="IN" language="en">
        <StoreMapInner
          storeName={storeSettings.storeName}
          storeAddress={storeSettings.address}
        />
      </APIProvider>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
        <span>{storeSettings.address}</span>
        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 font-semibold text-[#0284C7] hover:underline whitespace-nowrap shrink-0"
        >
          <Navigation className="w-3.5 h-3.5" />
          <span>Get directions on Google Maps</span>
        </a>
      </div>
    </div>
  );
};
