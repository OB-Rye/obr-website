"use client"

import { Fragment, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react"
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
  mobile: Placement
  desktop: Placement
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
  {
    name: "Silicon Valley",
    lat: 37.39,
    lon: -122.08,
    // Two short lines sit in the Pacific, just west of the dot.
    mobile: { x: 14.4, y: 34, anchor: "end" },
    desktop: { x: 14.7, y: 24.2, anchor: "end" },
  },
  {
    name: "Los Angeles",
    lat: 34.05,
    lon: -118.24,
    mobile: { x: 17.2, y: 62, anchor: "middle" },
    desktop: { x: 15.5, y: 37.2, anchor: "end" },
  },
  {
    name: "Oslo",
    lat: 59.91,
    lon: 10.75,
    mobile: { x: 43, y: 34, anchor: "end" },
    desktop: { x: 51.5, y: 9.4, anchor: "end" },
  },
  {
    name: "Stockholm",
    lat: 59.33,
    lon: 18.07,
    mobile: { x: 63, y: 34, anchor: "start" },
    desktop: { x: 56.5, y: 9.9, anchor: "start" },
  },
  {
    name: "Singapore",
    lat: 1.35,
    lon: 103.82,
    mobile: { x: 80.5, y: 78, anchor: "start" },
    desktop: { x: 80.7, y: 66.5, anchor: "start" },
  },
]

const otherLocations: Place[] = [
  { name: "Vancouver", lat: 49.28, lon: -123.12 },
  { name: "Denver", lat: 39.74, lon: -104.99 },
  { name: "Chicago", lat: 41.88, lon: -87.63 },
  { name: "Toronto", lat: 43.65, lon: -79.38 },
  { name: "New York", lat: 40.71, lon: -74.01 },
  { name: "Houston", lat: 29.76, lon: -95.37 },
  { name: "Rio de Janeiro", lat: -22.91, lon: -43.17 },
  { name: "Buenos Aires", lat: -34.6, lon: -58.38 },
  { name: "London", lat: 51.51, lon: -0.13 },
  { name: "Amsterdam", lat: 52.37, lon: 4.9 },
  { name: "Paris", lat: 48.86, lon: 2.35 },
  { name: "Munich", lat: 48.14, lon: 11.58 },
  { name: "Dubai", lat: 25.2, lon: 55.27 },
  { name: "Riyadh", lat: 24.71, lon: 46.68 },
  { name: "Lagos", lat: 6.52, lon: 3.38 },
  { name: "Nairobi", lat: -1.29, lon: 36.82 },
  { name: "Johannesburg", lat: -26.2, lon: 28.05 },
  { name: "Cape Town", lat: -33.92, lon: 18.42 },
  { name: "New Delhi", lat: 28.61, lon: 77.21 },
  { name: "Mumbai", lat: 19.08, lon: 72.88 },
  { name: "Bengaluru", lat: 12.97, lon: 77.59 },
  { name: "Beijing", lat: 39.9, lon: 116.41 },
  { name: "Shanghai", lat: 31.23, lon: 121.47 },
  { name: "Tokyo", lat: 35.68, lon: 139.65 },
  { name: "Taipei", lat: 25.03, lon: 121.57 },
  { name: "Hong Kong", lat: 22.32, lon: 114.17 },
  { name: "Hanoi", lat: 21.03, lon: 105.85 },
  { name: "Bangkok", lat: 13.76, lon: 100.5 },
  { name: "Sydney", lat: -33.87, lon: 151.21 },
]

const delayByLon = new Map(
  [...keyCities, ...otherLocations]
    .map((place) => place.lon)
    .sort((a, b) => a - b)
    .map((lon, index) => [lon, 80 + index * 32]),
)

const anchorClass: Record<Anchor, string> = {
  start: "text-left pl-1.5",
  end: "text-right pr-1.5",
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
  className,
  delay,
}: {
  name: string
  placement: Placement
  className: string
  delay: number
}) {
  const motionProps = markerMotion(delay)
  const label: ReactNode =
    name === "Silicon Valley" && className.includes("md:hidden") ? (
      <>
        Silicon
        <br />
        Valley
      </>
    ) : (
      name
    )

  return (
    <span
      className={`pointer-events-none absolute whitespace-nowrap text-[11px] font-semibold leading-tight tracking-wide text-[#F5C518] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] sm:text-xs md:text-[13px] ${anchorClass[placement.anchor]} ${className} ${motionProps.className}`}
      style={{
        left: `${placement.x}%`,
        top: `${placement.y}%`,
        transform: anchorTransform(placement.anchor),
        ...motionProps.style,
      }}
    >
      {label}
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
      { threshold: 0.22 },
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
      aria-label="World map of Ole Bent Rye's career. Highlighted places: Silicon Valley, Los Angeles, Oslo, Stockholm, and Singapore. Smaller dots mark other business locations."
    >
      <style>{`
        @media (prefers-reduced-motion: no-preference) {
          .obr-map-marker { opacity: 0; }
          .obr-map-inview .obr-map-marker {
            opacity: 1;
            transition: opacity 700ms ease-out;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .obr-map-marker {
            opacity: 1 !important;
            transition: none !important;
          }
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
            <g key={city.name} className={motionProps.className} style={motionProps.style}>
              <line
                x1={point.x}
                y1={point.y}
                x2={city.mobile.x}
                y2={city.mobile.y}
                className="md:hidden"
                stroke="#F5C518"
                strokeOpacity="0.8"
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
              />
              <line
                x1={point.x}
                y1={point.y}
                x2={city.desktop.x}
                y2={city.desktop.y}
                className="hidden md:block"
                stroke="#F5C518"
                strokeOpacity="0.8"
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
              />
            </g>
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
            <span
              className={`absolute left-1/2 top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#F5C518]/25 blur-[3px] sm:h-9 sm:w-9 ${motionProps.className}`}
              style={motionProps.style}
            />
            <span
              className={`absolute left-1/2 top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#F5C518]/80 sm:h-[18px] sm:w-[18px] ${motionProps.className}`}
              style={motionProps.style}
            />
            <span
              className={`absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#F5C518] shadow-[0_0_10px_2px_rgba(245,197,24,0.85)] sm:h-2 sm:w-2 ${motionProps.className}`}
              style={motionProps.style}
            />
          </span>
        )
      })}

      {keyCities.map((city) => {
        const delay = delayByLon.get(city.lon) ?? 0
        return (
          <Fragment key={city.name}>
            <CityLabel
              name={city.name}
              placement={city.mobile}
              className="md:hidden"
              delay={delay}
            />
            <CityLabel
              name={city.name}
              placement={city.desktop}
              className="hidden md:inline"
              delay={delay}
            />
          </Fragment>
        )
      })}
    </div>
  )
}
