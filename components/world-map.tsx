"use client"

import { useLayoutEffect, useRef, useState, type CSSProperties } from "react"
import {
  MAP_HEIGHT,
  MAP_LAT_MAX,
  MAP_LAT_MIN,
  MAP_WIDTH,
  WORLD_LAND_PATH,
} from "@/lib/world-land-path"

const LAT_SPAN = MAP_LAT_MAX - MAP_LAT_MIN

type Anchor = "start" | "end" | "middle"

type Placement = {
  x: number
  y: number
  anchor: Anchor
}

type KeyCity = {
  name: string
  lat: number
  lon: number
  label: Placement
  primary?: boolean
}

type Place = {
  name: string
  lat: number
  lon: number
}

/** Equirectangular percent position inside the cropped map. */
export function projectPercent(lon: number, lat: number) {
  return {
    x: ((lon + 180) / 360) * 100,
    y: ((MAP_LAT_MAX - lat) / LAT_SPAN) * 100,
  }
}

const keyCities: KeyCity[] = [
  { name: "Silicon Valley", lat: 37.39, lon: -122.08, primary: true, label: { x: 14.9, y: 24.6, anchor: "end" } },
  { name: "Los Angeles", lat: 34.05, lon: -118.24, primary: true, label: { x: 15.9, y: 35.2, anchor: "end" } },
  { name: "Hilo", lat: 19.72, lon: -155.08, label: { x: 5.4, y: 40.2, anchor: "end" } },
  { name: "New York", lat: 40.71, lon: -74.01, label: { x: 30.7, y: 22.8, anchor: "start" } },
  { name: "Buenos Aires", lat: -34.6, lon: -58.38, label: { x: 35.3, y: 85.6, anchor: "start" } },
  { name: "Oslo", lat: 59.91, lon: 10.75, primary: true, label: { x: 51.5, y: 8.0, anchor: "end" } },
  { name: "Stockholm", lat: 59.33, lon: 18.07, primary: true, label: { x: 56.4, y: 8.2, anchor: "start" } },
  { name: "Paris", lat: 48.86, lon: 2.35, label: { x: 49.0, y: 21.6, anchor: "end" } },
  { name: "Johannesburg", lat: -26.2, lon: 28.05, label: { x: 56.3, y: 77.8, anchor: "end" } },
  { name: "Dubai", lat: 25.2, lon: 55.27, label: { x: 66.7, y: 42.6, anchor: "start" } },
  { name: "New Delhi", lat: 28.61, lon: 77.21, label: { x: 70.0, y: 31.6, anchor: "end" } },
  { name: "Bengaluru", lat: 12.97, lon: 77.59, label: { x: 70.0, y: 54.8, anchor: "end" } },
  { name: "Hanoi", lat: 21.03, lon: 105.85, label: { x: 77.9, y: 39.2, anchor: "end" } },
  { name: "Bangkok", lat: 13.76, lon: 100.5, primary: true, label: { x: 79.4, y: 52.4, anchor: "start" } },
  { name: "Singapore", lat: 1.35, lon: 103.82, primary: true, label: { x: 80.4, y: 63.6, anchor: "start" } },
  { name: "Beijing", lat: 39.9, lon: 116.41, label: { x: 80.7, y: 23.6, anchor: "end" } },
  { name: "Tokyo", lat: 35.68, lon: 139.65, label: { x: 90.2, y: 28.4, anchor: "start" } },
  { name: "Sydney", lat: -33.87, lon: 151.21, primary: true, label: { x: 90.5, y: 84.2, anchor: "end" } },
]

const otherLocations: Place[] = [
  { name: "Anchorage", lat: 61.22, lon: -149.9 },
  { name: "Fairbanks", lat: 64.84, lon: -147.72 },
  { name: "Valdez", lat: 61.13, lon: -146.35 },
  { name: "Vancouver", lat: 49.28, lon: -123.12 },
  { name: "Denver", lat: 39.74, lon: -104.99 },
  { name: "Chicago", lat: 41.88, lon: -87.63 },
  { name: "Toronto", lat: 43.65, lon: -79.38 },
  { name: "Houston", lat: 29.76, lon: -95.37 },
  { name: "Rio de Janeiro", lat: -22.91, lon: -43.17 },
  { name: "London", lat: 51.51, lon: -0.13 },
  { name: "Amsterdam", lat: 52.37, lon: 4.9 },
  { name: "Munich", lat: 48.14, lon: 11.58 },
  { name: "Riyadh", lat: 24.71, lon: 46.68 },
  { name: "Lagos", lat: 6.52, lon: 3.38 },
  { name: "Nairobi", lat: -1.29, lon: 36.82 },
  { name: "Cape Town", lat: -33.92, lon: 18.42 },
  { name: "Miami", lat: 25.76, lon: -80.19 },
  { name: "Lisbon", lat: 38.72, lon: -9.14 },
  { name: "Madrid", lat: 40.42, lon: -3.7 },
  { name: "Barcelona", lat: 41.39, lon: 2.17 },
  { name: "Rome", lat: 41.9, lon: 12.5 },
  { name: "Mumbai", lat: 19.08, lon: 72.88 },
  { name: "Hua Hin", lat: 12.57, lon: 99.96 },
  { name: "Jakarta", lat: -6.21, lon: 106.85 },
  { name: "Manila", lat: 14.6, lon: 120.98 },
  { name: "Guangzhou", lat: 23.13, lon: 113.26 },
  { name: "Shanghai", lat: 31.23, lon: 121.47 },
  { name: "Seoul", lat: 37.57, lon: 126.98 },
  { name: "Moscow", lat: 55.76, lon: 37.62 },
  { name: "Novosibirsk", lat: 55.01, lon: 82.94 },
  { name: "Irkutsk", lat: 52.29, lon: 104.3 },
  { name: "Khabarovsk", lat: 48.48, lon: 135.08 },
  { name: "Cairns", lat: -16.92, lon: 145.77 },
  { name: "Brisbane", lat: -27.47, lon: 153.03 },
  { name: "Melbourne", lat: -37.81, lon: 144.96 },
  { name: "Auckland", lat: -36.85, lon: 174.76 },
  { name: "Taipei", lat: 25.03, lon: 121.57 },
  { name: "Hong Kong", lat: 22.32, lon: 114.17 },
]

const delayByLon = new Map(
  [...keyCities, ...otherLocations]
    .map((place) => place.lon)
    .sort((a, b) => a - b)
    .map((lon, index) => [lon, 80 + index * 32]),
)

const anchorClass: Record<Anchor, string> = {
  start: "text-left",
  end: "text-right",
  middle: "text-center",
}

function anchorTransform(anchor: Anchor) {
  if (anchor === "start") return "translate(0, -50%)"
  if (anchor === "end") return "translate(-100%, -50%)"
  return "translate(-50%, -50%)"
}

function markerMotion(delay: number): { className: string; style: CSSProperties } {
  return {
    className: "obr-map-marker",
    style: { transitionDelay: `${delay}ms` },
  }
}

function CityLabel({
  name,
  placement,
  delay,
  primary,
}: {
  name: string
  placement: Placement
  delay: number
  primary?: boolean
}) {
  const motionProps = markerMotion(delay)
  const type = primary
    ? "text-[13px] font-bold min-[1120px]:text-sm"
    : "text-xs font-semibold min-[1120px]:text-[13px]"

  return (
    <span
      className={`pointer-events-none absolute whitespace-nowrap rounded-sm bg-[#061018]/85 px-1 py-px leading-none tracking-wide text-[#F5C518] shadow-[0_0_0_1px_rgba(6,16,24,0.8),0_1px_2px_rgba(0,0,0,0.9)] ${type} ${anchorClass[placement.anchor]} ${motionProps.className}`}
      style={{
        left: `${placement.x}%`,
        top: `${placement.y}%`,
        transform: anchorTransform(placement.anchor),
        ...motionProps.style,
      }}
    >
      {name}
    </span>
  )
}

export function WorldMap() {
  const ref = useRef<HTMLDivElement>(null)
  const [inView, setInView] = useState(false)

  useLayoutEffect(() => {
    const node = ref.current
    if (!node) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true)
          observer.disconnect()
        }
      },
      { threshold: 0.18 },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={ref}
      className={`relative w-full ${inView ? "obr-map-inview" : ""}`}
      style={{ aspectRatio: `${MAP_WIDTH} / ${MAP_HEIGHT}` }}
      role="img"
      aria-label="World map of Ole Bent Rye's career locations. A Cisco logo sits above Silicon Valley. Labeled places: Hilo, Silicon Valley, Los Angeles, New York, Buenos Aires, Oslo, Stockholm, Paris, Johannesburg, Dubai, New Delhi, Bengaluru, Bangkok, Hanoi, Singapore, Beijing, Tokyo, and Sydney. Smaller dots mark other business locations."
    >
      <style>{`
        @media (prefers-reduced-motion: no-preference) {
          .obr-map-marker { opacity: 0; }
          .obr-map-inview .obr-map-marker {
            opacity: 1;
            transition: opacity 700ms ease-out;
          }
        }
        @media (prefers-reduced-motion: no-preference) {
          .obr-map-inview .obr-primary-ring {
            animation: obr-halo-pulse 3.6s ease-in-out infinite;
          }
        }
        @keyframes obr-halo-pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.12); }
        }
        @media (prefers-reduced-motion: reduce) {
          .obr-map-marker {
            opacity: 1 !important;
            transition: none !important;
          }
          .obr-swipe-hint, .obr-swipe-hint-left { animation: none !important; }
        }
        @media (prefers-reduced-motion: no-preference) {
          .obr-swipe-hint { animation: obr-swipe-nudge 1.6s ease-in-out infinite; }
          .obr-swipe-hint-left { animation: obr-swipe-nudge-left 1.6s ease-in-out infinite; }
        }
        @keyframes obr-swipe-nudge {
          0%, 100% { transform: translateX(0); }
          50% { transform: translateX(4px); }
        }
        @keyframes obr-swipe-nudge-left {
          0%, 100% { transform: translateX(0); }
          50% { transform: translateX(-4px); }
        }
      `}</style>
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="obr-ocean" cx="50%" cy="45%" r="78%">
            <stop offset="0%" stopColor="#163454" />
            <stop offset="62%" stopColor="#0C1E36" />
            <stop offset="100%" stopColor="#081422" />
          </radialGradient>
          <linearGradient id="obr-land" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6E8AA3" />
            <stop offset="100%" stopColor="#516980" />
          </linearGradient>
        </defs>
        <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="url(#obr-ocean)" />
        <path d={WORLD_LAND_PATH} fill="url(#obr-land)" />
      </svg>

      <svg
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {keyCities.map((city) => {
          const point = projectPercent(city.lon, city.lat)
          const delay = delayByLon.get(city.lon) ?? 0
          const motionProps = markerMotion(delay)
          return (
            <line
              key={city.name}
              x1={point.x}
              y1={point.y}
              x2={city.label.x}
              y2={city.label.y}
              className={motionProps.className}
              style={motionProps.style}
              stroke="#F5C518"
              strokeOpacity="0.85"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
          )
        })}
      </svg>

      {otherLocations.map((place) => {
        const point = projectPercent(place.lon, place.lat)
        const delay = delayByLon.get(place.lon) ?? 0
        const motionProps = markerMotion(delay)
        return (
          <span
            key={place.name}
            className={`pointer-events-none absolute h-[5px] w-[5px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#F7EBD0] shadow-[0_0_6px_1px_rgba(247,235,208,0.55)] sm:h-1.5 sm:w-1.5 ${motionProps.className}`}
            style={{ left: `${point.x}%`, top: `${point.y}%`, ...motionProps.style }}
            aria-hidden="true"
          />
        )
      })}

      {keyCities.map((city) => {
        const point = projectPercent(city.lon, city.lat)
        const delay = delayByLon.get(city.lon) ?? 0
        const motionProps = markerMotion(delay)
        return (
          <span
            key={city.name}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${point.x}%`, top: `${point.y}%` }}
            aria-hidden="true"
          >
            {city.primary ? (
              <>
                <span
                  className={`absolute left-1/2 top-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#F5C518]/40 blur-[3px] sm:h-11 sm:w-11 ${motionProps.className}`}
                  style={motionProps.style}
                />
                <span className="absolute left-1/2 top-1/2 h-[18px] w-[18px] -translate-x-1/2 -translate-y-1/2 sm:h-6 sm:w-6">
                  <span
                    className={`obr-primary-ring block h-full w-full rounded-full border border-[#F5C518] ${motionProps.className}`}
                    style={motionProps.style}
                  />
                </span>
                <span
                  className={`absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#F5C518] shadow-[0_0_12px_3px_rgba(245,197,24,0.95)] sm:h-2.5 sm:w-2.5 ${motionProps.className}`}
                  style={motionProps.style}
                />
              </>
            ) : (
              <span
                className={`absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#F5C518] sm:h-2.5 sm:w-2.5 ${motionProps.className}`}
                style={motionProps.style}
              />
            )}
          </span>
        )
      })}

      {keyCities.map((city) => (
        <CityLabel
          key={city.name}
          name={city.name}
          placement={city.label}
          delay={delayByLon.get(city.lon) ?? 0}
          primary={city.primary}
        />
      ))}

      <span
        className="obr-map-marker pointer-events-none absolute w-[6.1%] rounded-md bg-white px-1 py-0.5 shadow-[0_1px_4px_rgba(8,20,34,0.28)]"
        style={{
          left: "14.9%",
          top: "24.6%",
          transform: "translate(calc(-100% - 0.7rem), calc(-100% - 0.75rem))",
          transitionDelay: `${delayByLon.get(-122.08) ?? 0}ms`,
        }}
      >
        <img src="/logos/cisco.png" alt="Cisco" className="h-auto w-full" />
      </span>

      <p className="obr-map-marker pointer-events-none absolute bottom-[4.5%] left-[46%] hidden -translate-x-1/2 text-[13px] font-medium tracking-[0.18em] text-[#F6E7B0] min-[1120px]:block">
        Where I lived and worked
      </p>
    </div>
  )
}
