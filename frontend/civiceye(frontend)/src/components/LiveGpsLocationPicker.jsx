import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Crosshair, Loader2, Map as MapIcon, CheckCircle2, AlertTriangle } from 'lucide-react'

const DEFAULT_CENTER = [17.3297, 76.8343]

/**
 * Live GPS Location Collection + Interactive Leaflet Pin Picker.
 * Supports one-tap browser Geolocation (high accuracy), reverse geocoding
 * via OpenStreetMap Nominatim, and click/drag map refinement.
 */
export default function LiveGpsLocationPicker({
  latitude,
  longitude,
  onLocationChange
}) {
  const mapContainerRef = useRef(null)
  const mapInstanceRef = useRef(null)
  const markerRef = useRef(null)
  const accuracyCircleRef = useRef(null)

  const [locating, setLocating] = useState(false)
  const [reverseLoading, setReverseLoading] = useState(false)
  const [accuracy, setAccuracy] = useState(null)
  const [gpsError, setGpsError] = useState('')
  const [showMap, setShowMap] = useState(false)

  const parsedLat = Number(latitude)
  const parsedLon = Number(longitude)
  const hasCoords =
    latitude !== '' &&
    longitude !== '' &&
    Number.isFinite(parsedLat) &&
    Number.isFinite(parsedLon)

  async function reverseGeocode(lat, lon) {
    setReverseLoading(true)
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`
      const res = await fetch(url, {
        headers: { Accept: 'application/json' }
      })
      if (!res.ok) return null
      const data = await res.json()
      return data?.display_name || null
    } catch {
      return null
    } finally {
      setReverseLoading(false)
    }
  }

  async function applyCoordinates(lat, lon, acc = null, shouldReverse = true) {
    const fixedLat = Number(lat).toFixed(6)
    const fixedLon = Number(lon).toFixed(6)
    if (acc !== null) setAccuracy(Math.round(acc))

    onLocationChange({
      latitude: fixedLat,
      longitude: fixedLon
    })

    if (shouldReverse) {
      const resolvedAddress = await reverseGeocode(fixedLat, fixedLon)
      if (resolvedAddress) {
        onLocationChange({
          latitude: fixedLat,
          longitude: fixedLon,
          address: resolvedAddress
        })
      }
    }
  }

  function handleGetCurrentLocation() {
    setGpsError('')

    if (!('geolocation' in navigator)) {
      setGpsError('Geolocation is not supported by your browser.')
      return
    }

    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lon, accuracy: acc } = pos.coords
        setShowMap(true)
        await applyCoordinates(lat, lon, acc, true)
        setLocating(false)
      },
      (err) => {
        setLocating(false)
        if (err.code === err.PERMISSION_DENIED) {
          setGpsError('Location permission denied. Allow GPS access or pick a spot on the map.')
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          setGpsError('GPS signal unavailable. Try picking your location on the map.')
        } else {
          setGpsError('GPS request timed out. Try again or pick on the map.')
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 0
      }
    )
  }

  // Initialize / update interactive Leaflet map when opened
  useEffect(() => {
    if (!showMap || !mapContainerRef.current) return

    if (!mapInstanceRef.current) {
      const initialCenter = hasCoords ? [parsedLat, parsedLon] : DEFAULT_CENTER
      const map = L.map(mapContainerRef.current, {
        center: initialCenter,
        zoom: hasCoords ? 16 : 13,
        zoomControl: true
      })

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19
      }).addTo(map)

      const pinIcon = L.divIcon({
        className: 'civiceye-gps-pin',
        html: `<div style="width:18px;height:18px;border-radius:9999px;background:#10b981;border:3px solid #ffffff;box-shadow:0 0 14px rgba(16,185,129,0.9);"></div>`,
        iconSize: [18, 18],
        iconAnchor: [9, 9]
      })

      const marker = L.marker(initialCenter, {
        draggable: true,
        icon: pinIcon
      }).addTo(map)

      marker.on('dragend', async () => {
        const pos = marker.getLatLng()
        setAccuracy(null)
        await applyCoordinates(pos.lat, pos.lng, null, true)
      })

      map.on('click', async (e) => {
        const { lat, lng } = e.latlng
        marker.setLatLng([lat, lng])
        setAccuracy(null)
        await applyCoordinates(lat, lng, null, true)
      })

      mapInstanceRef.current = map
      markerRef.current = marker

      setTimeout(() => map.invalidateSize(), 150)
    }

    return () => {
      if (!showMap && mapInstanceRef.current) {
        mapInstanceRef.current.remove()
        mapInstanceRef.current = null
        markerRef.current = null
        accuracyCircleRef.current = null
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showMap])

  // Sync marker & accuracy circle when coordinates change
  useEffect(() => {
    const map = mapInstanceRef.current
    const marker = markerRef.current
    if (!map || !marker || !hasCoords) return

    const target = [parsedLat, parsedLon]
    marker.setLatLng(target)
    map.flyTo(target, Math.max(map.getZoom(), 16), { duration: 0.7 })

    if (accuracyCircleRef.current) {
      accuracyCircleRef.current.remove()
      accuracyCircleRef.current = null
    }

    if (accuracy && accuracy > 0) {
      accuracyCircleRef.current = L.circle(target, {
        radius: accuracy,
        color: '#22d3ee',
        fillColor: '#22d3ee',
        fillOpacity: 0.14,
        weight: 1.5
      }).addTo(map)
    }
  }, [hasCoords, parsedLat, parsedLon, accuracy])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove()
        mapInstanceRef.current = null
      }
    }
  }, [])

  return (
    <div className="mb-3 space-y-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleGetCurrentLocation}
          disabled={locating}
          className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3.5 py-2 text-xs font-bold text-emerald-300 transition hover:border-emerald-400/60 hover:bg-emerald-500/25 disabled:opacity-60"
        >
          {locating ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <Crosshair size={14} />
          )}
          {locating ? 'Acquiring GPS Signal...' : 'Use Live GPS Location'}
        </button>

        <button
          type="button"
          onClick={() => setShowMap((prev) => !prev)}
          className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/25 bg-cyan-400/10 px-3.5 py-2 text-xs font-bold text-cyan-300 transition hover:border-cyan-400/50 hover:bg-cyan-400/20"
        >
          <MapIcon size={14} />
          {showMap ? 'Hide Map Picker' : 'Pick on Map'}
        </button>

        {hasCoords && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-[11px] font-semibold text-emerald-300">
            <CheckCircle2 size={12} />
            GPS Locked{accuracy ? ` (±${accuracy}m)` : ''}
          </span>
        )}

        {hasCoords && (
          <a
            href={`https://maps.google.com/?q=${parsedLat},${parsedLon}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-lime-400/35 bg-lime-400/15 px-3 py-2 text-xs font-bold text-lime-300 transition hover:bg-lime-400/25"
          >
            <MapIcon size={13} />
            Open in Google Maps
          </a>
        )}

        {reverseLoading && (
          <span className="inline-flex items-center gap-1.5 text-[11px] text-cyan-300">
            <Loader2 size={12} className="animate-spin" />
            Resolving street address...
          </span>
        )}
      </div>

      {gpsError && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-400/30 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200">
          <AlertTriangle size={14} className="shrink-0 text-amber-400" />
          <span>{gpsError}</span>
        </div>
      )}

      {showMap && (
        <div className="overflow-hidden rounded-2xl border border-cyan-400/25 bg-[#07111f]">
          <div
            ref={mapContainerRef}
            className="h-56 w-full"
            style={{ zIndex: 1 }}
          />
          <div className="flex items-center justify-between border-t border-cyan-400/15 px-3.5 py-2 text-[11px] text-slate-400">
            <span>Click anywhere on the map or drag the green pin to fine-tune.</span>
            {hasCoords && (
              <span className="font-mono text-cyan-300">
                {parsedLat.toFixed(4)}, {parsedLon.toFixed(4)}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
