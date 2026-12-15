"use client"

import { useEffect, useRef, useState } from "react"
import { WorldMap } from "@/components/world-map"

const stats = [
  {
    label: "Lived in",
    value: (
      <>
        <span className="block whitespace-nowrap">
          <span className="text-[#F5C518]">7</span>{" "}
          <span className="text-base font-medium text-slate-100 sm:text-lg lg:text-xl">countries</span>
        </span>
        <span className="mt-1.5 block whitespace-nowrap">
          <span className="text-[#F5C518]">3</span>{" "}
          <span className="text-base font-medium text-slate-100 sm:text-lg lg:text-xl">continents</span>
        </span>
      </>
    ),
    wide: true,
  },
  {
    label: "Markets worked in",
    value: <span className="text-[#F5C518]">75+</span>,
  },
  {
    label: "Years at Cisco",
    value: <span className="text-[#F5C518]">18</span>,
  },
]

function Chevron({ direction }: { direction: "left" | "right" }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden="true">
      {direction === "right" ? (
        <path d="M9 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <path d="M15 5l-7 7 7 7" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  )
}

function MapScroller() {
  const scrollerRef = useRef<HTMLDivElement>(null)
  const stopPanRef = useRef<() => void>(() => {})
  const [canScroll, setCanScroll] = useState(false)
  const [showText, setShowText] = useState(true)
  const [edges, setEdges] = useState({ left: false, right: true })

  useEffect(() => {
    const el = scrollerRef.current
    if (!el) return
    const update = () => setCanScroll(el.scrollWidth > el.clientWidth + 8)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const el = scrollerRef.current
    if (!el || !canScroll) return

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let frame = 0
    let stopped = false
    let showLeft = el.scrollLeft > 16
    let showRight = el.scrollWidth - el.clientWidth - el.scrollLeft > 16

    const syncEdges = () => {
      const max = Math.max(0, el.scrollWidth - el.clientWidth)
      const nextLeft = el.scrollLeft > 16
      const nextRight = max - el.scrollLeft > 16
      if (nextLeft === showLeft && nextRight === showRight) return
      showLeft = nextLeft
      showRight = nextRight
      setEdges({ left: nextLeft, right: nextRight })
    }

    const stopPan = () => {
      stopped = true
      cancelAnimationFrame(frame)
    }
    stopPanRef.current = stopPan

    const onUser = () => {
      stopPan()
      setShowText(false)
    }

    // Scroll events also fire for the auto-pan. They only update the arrows.
    el.addEventListener("scroll", syncEdges, { passive: true })
    el.addEventListener("pointerdown", onUser)
    el.addEventListener("touchstart", onUser, { passive: true })
    el.addEventListener("wheel", onUser, { passive: true })
    syncEdges()

    let viewObserver: IntersectionObserver | undefined
    if (!reduce) {
      const maxScroll = () => Math.max(0, el.scrollWidth - el.clientWidth)
      const outward = 14000
      const pause = 900
      const back = 14000
      let start = 0

      const tick = (now: number) => {
        if (stopped) return
        if (!start) start = now
        const elapsed = now - start
        const max = maxScroll()
        let next = 0
        if (elapsed < outward) {
          const p = elapsed / outward
          next = (0.5 - 0.5 * Math.cos(Math.PI * p)) * max
        } else if (elapsed < outward + pause) {
          next = max
        } else if (elapsed < outward + pause + back) {
          const p = (elapsed - outward - pause) / back
          next = max * (1 - (0.5 - 0.5 * Math.cos(Math.PI * p)))
        } else {
          el.scrollLeft = 0
          syncEdges()
          return
        }
        el.scrollLeft = next
        frame = requestAnimationFrame(tick)
      }

      viewObserver = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting && !stopped) {
            frame = requestAnimationFrame(tick)
            viewObserver?.disconnect()
          }
        },
        { threshold: 0.35 },
      )
      viewObserver.observe(el)
    }

    return () => {
      stopped = true
      cancelAnimationFrame(frame)
      viewObserver?.disconnect()
      el.removeEventListener("scroll", syncEdges)
      el.removeEventListener("pointerdown", onUser)
      el.removeEventListener("touchstart", onUser)
      el.removeEventListener("wheel", onUser)
    }
  }, [canScroll])

  const scrollByDirection = (direction: 1 | -1) => {
    const el = scrollerRef.current
    if (!el) return
    stopPanRef.current()
    setShowText(false)
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    el.scrollBy({
      left: direction * Math.max(160, el.clientWidth * 0.72),
      behavior: reduce ? "auto" : "smooth",
    })
  }

  return (
    <div className="mt-8 sm:mt-10">
      <div className="relative">
        <div
          ref={scrollerRef}
          className="overflow-x-auto overscroll-x-contain [-webkit-overflow-scrolling:touch] min-[1120px]:overflow-visible"
          tabIndex={canScroll ? 0 : undefined}
          aria-label={canScroll ? "Career map. Swipe sideways to see more of the world." : undefined}
        >
          <div className="w-[1120px] min-[1120px]:w-full">
            <WorldMap />
          </div>
        </div>
        {canScroll && edges.left && (
          <>
            <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-[#081422] via-[#081422]/75 to-transparent min-[1120px]:hidden" />
            <button
              type="button"
              aria-label="Scroll map left"
              onClick={() => scrollByDirection(-1)}
              className="absolute left-2 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[#F5C518] bg-[#061018]/90 text-[#F5C518] shadow-[0_0_16px_rgba(0,0,0,0.45)] min-[1120px]:hidden"
            >
              <span className="obr-swipe-hint-left inline-flex">
                <Chevron direction="left" />
              </span>
            </button>
          </>
        )}
        {canScroll && edges.right && (
          <>
            <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-[#081422] via-[#081422]/80 to-transparent min-[1120px]:hidden" />
            <button
              type="button"
              aria-label="Scroll map right"
              onClick={() => scrollByDirection(1)}
              className="absolute right-2 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[#F5C518] bg-[#061018]/90 text-[#F5C518] shadow-[0_0_16px_rgba(0,0,0,0.45)] min-[1120px]:hidden"
            >
              <span className="obr-swipe-hint inline-flex">
                <Chevron direction="right" />
              </span>
            </button>
          </>
        )}
      </div>
      {canScroll && showText && (
        <p className="mt-3 text-center text-sm font-semibold tracking-wide text-[#F5C518] min-[1120px]:hidden">
          Swipe to explore <span className="obr-swipe-hint inline-block">→</span>
        </p>
      )}
    </div>
  )
}

export function GlobalExperience() {
  return (
    <section aria-labelledby="global-experience-heading" className="relative bg-[#081422] py-12 text-white sm:py-16 lg:py-20">
      <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
        <h2
          id="global-experience-heading"
          className="text-2xl font-bold tracking-tight text-white sm:text-3xl lg:text-4xl"
        >
          Global Business. Local Rules.
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-sm font-light leading-relaxed text-slate-300 sm:mt-4 sm:text-base lg:text-lg">
          Win more deals. Build stronger teams. Master cultural differences in the age of AI.
        </p>
      </div>

      <MapScroller />

      <dl className="mx-auto mt-10 grid max-w-5xl grid-cols-2 items-end gap-x-6 gap-y-10 px-4 sm:mt-14 sm:px-6 md:grid-cols-3 md:gap-8">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className={`flex flex-col items-center text-center ${stat.wide ? "col-span-2 md:col-span-1" : ""}`}
          >
            <dt className="order-2 mt-3 text-[13px] font-semibold uppercase leading-tight tracking-[0.08em] text-[#F6E7B0] sm:mt-4 sm:text-sm sm:tracking-[0.12em]">
              {stat.label}
            </dt>
            <dd className="order-1 text-4xl font-semibold leading-none tracking-tight sm:text-5xl">{stat.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
