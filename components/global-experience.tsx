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
    if (!el) return

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    // Mostly constant speed. The first and last 8% ease in and out so the
    // middle of the trip does not rush.
    const outward = 22000
    const hold = 800
    const back = 12000
    const startDelay = 2000
    const visibleStart = 0.45
    const visiblePause = 0.28
    const easeEdge = 0.08

    const easeEnds = (p: number) => {
      if (p <= 0) return 0
      if (p >= 1) return 1
      const v = 1 / (1 - easeEdge)
      const integral = (u: number) => u * u * u - 0.5 * u * u * u * u
      if (p < easeEdge) return v * easeEdge * integral(p / easeEdge)
      const cruised = v * easeEdge * 0.5 + v * (Math.min(p, 1 - easeEdge) - easeEdge)
      if (p <= 1 - easeEdge) return cruised
      const u = (p - (1 - easeEdge)) / easeEdge
      return cruised + v * easeEdge * (u - integral(u))
    }

    let frame = 0
    let delayFrame = 0
    let dead = false
    let stopped = false
    let completed = false
    let running = false
    let elapsed = 0
    let last = 0
    let delayStart = 0
    // The phone hero is only 60vh, so the map is already ~45% visible at the
    // top of the page. Wait until the page actually scrolls before panning,
    // otherwise the trip finishes while the reader is still on the hero.
    let armed = window.scrollY > 80
    const initialScrollY = window.scrollY
    let showLeft = el.scrollLeft > 16
    let showRight = el.scrollWidth - el.clientWidth - el.scrollLeft > 16

    const maxScroll = () => Math.max(0, el.scrollWidth - el.clientWidth)

    const syncEdges = () => {
      const max = maxScroll()
      const nextLeft = el.scrollLeft > 16
      const nextRight = max - el.scrollLeft > 16
      if (nextLeft === showLeft && nextRight === showRight) return
      showLeft = nextLeft
      showRight = nextRight
      setEdges({ left: nextLeft, right: nextRight })
    }

    const visibleRatio = () => {
      const rect = el.getBoundingClientRect()
      if (rect.height < 40) return 0
      const vv = window.visualViewport
      const viewTop = vv ? vv.offsetTop : 0
      const viewHeight = vv ? vv.height : window.innerHeight
      const visible = Math.min(rect.bottom, viewTop + viewHeight) - Math.max(rect.top, viewTop)
      return Math.max(0, visible) / rect.height
    }

    const releaseScroll = () => {
      el.style.touchAction = ""
      el.style.scrollSnapType = ""
    }

    const clearDelay = () => {
      delayStart = 0
      cancelAnimationFrame(delayFrame)
    }

    const stopPan = () => {
      if (dead || stopped || completed) return
      stopped = true
      running = false
      clearDelay()
      cancelAnimationFrame(frame)
      releaseScroll()
      el.dataset.mapPan = "cancelled"
      setShowText(false)
    }
    stopPanRef.current = stopPan

    const tick = (now: number) => {
      if (dead || stopped || completed || !running) return
      if (last === 0) {
        last = now
        frame = requestAnimationFrame(tick)
        return
      }
      elapsed += Math.min(48, now - last)
      last = now
      const max = maxScroll()
      if (max < 8) {
        frame = requestAnimationFrame(tick)
        return
      }
      const total = outward + hold + back
      let next = 0
      if (elapsed < outward) {
        next = easeEnds(elapsed / outward) * max
      } else if (elapsed < outward + hold) {
        next = max
      } else if (elapsed < total) {
        next = max * (1 - easeEnds((elapsed - outward - hold) / back))
      } else {
        el.scrollLeft = 0
        completed = true
        running = false
        releaseScroll()
        el.dataset.mapPan = "done"
        syncEdges()
        return
      }
      el.scrollLeft = next
      syncEdges()
      frame = requestAnimationFrame(tick)
    }

    const startOrResume = () => {
      if (reduce || dead || stopped || completed || running || !armed) return
      if (maxScroll() < 8) return
      running = true
      last = 0
      if (elapsed === 0) el.scrollLeft = 0
      // pan-y keeps vertical page scrolling native and leaves horizontal
      // position to scrollLeft, which iOS otherwise drops mid-gesture.
      el.style.touchAction = "pan-y"
      el.style.scrollSnapType = "none"
      el.dataset.mapPan = "running"
      frame = requestAnimationFrame(tick)
    }

    const pause = () => {
      if (!running) return
      running = false
      last = 0
      cancelAnimationFrame(frame)
      if (!stopped && !completed) el.dataset.mapPan = "paused"
    }

    const watchDelay = (now: number) => {
      if (dead || stopped || completed || running || !delayStart) return
      if (now - delayStart >= startDelay) {
        clearDelay()
        startOrResume()
        return
      }
      delayFrame = requestAnimationFrame(watchDelay)
    }

    const updateVisibility = () => {
      if (reduce || dead || stopped || completed) return
      const ratio = visibleRatio()
      if (running) {
        if (ratio < visiblePause) pause()
        return
      }
      if (ratio < visibleStart || !armed) {
        if (delayStart) {
          clearDelay()
          el.dataset.mapPan = elapsed > 0 ? "paused" : "idle"
        }
        return
      }
      if (elapsed > 0) {
        startOrResume()
        return
      }
      if (!delayStart) {
        delayStart = performance.now()
        el.dataset.mapPan = "waiting"
        delayFrame = requestAnimationFrame(watchDelay)
      }
    }

    const onPageScroll = () => {
      if (Math.abs(window.scrollY - initialScrollY) > 24) armed = true
      updateVisibility()
    }

    // Vertical drags scroll the page and must not cancel the pan.
    // A horizontal drag, a mouse press, or a sideways wheel does.
    let tracking = false
    let touchX = 0
    let touchY = 0
    const onTouchStart = (event: TouchEvent) => {
      const touch = event.touches[0]
      if (!touch) return
      tracking = true
      touchX = touch.clientX
      touchY = touch.clientY
    }
    const onTouchMove = (event: TouchEvent) => {
      if (!tracking) return
      const touch = event.touches[0]
      if (!touch) return
      const dx = touch.clientX - touchX
      const dy = touch.clientY - touchY
      if (Math.abs(dx) < 12 && Math.abs(dy) < 12) return
      tracking = false
      if (Math.abs(dx) > Math.abs(dy)) stopPan()
    }
    const onTouchEnd = () => {
      tracking = false
    }
    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === "mouse" || event.pointerType === "pen") stopPan()
    }
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) > 8 && Math.abs(event.deltaX) > Math.abs(event.deltaY)) stopPan()
    }

    el.addEventListener("scroll", syncEdges, { passive: true })
    el.addEventListener("touchstart", onTouchStart, { passive: true })
    el.addEventListener("touchmove", onTouchMove, { passive: true })
    el.addEventListener("touchend", onTouchEnd, { passive: true })
    el.addEventListener("touchcancel", onTouchEnd, { passive: true })
    el.addEventListener("pointerdown", onPointerDown)
    el.addEventListener("wheel", onWheel, { passive: true })
    syncEdges()

    let viewObserver: IntersectionObserver | undefined
    if (!reduce) {
      window.addEventListener("scroll", onPageScroll, { passive: true })
      el.dataset.mapPan = "idle"
      viewObserver = new IntersectionObserver(() => updateVisibility(), {
        threshold: [0, 0.25, 0.4, 0.45, 0.5, 0.75, 1],
      })
      viewObserver.observe(el)
      window.addEventListener("resize", updateVisibility)
      window.visualViewport?.addEventListener("resize", updateVisibility)
      window.visualViewport?.addEventListener("scroll", updateVisibility)
      requestAnimationFrame(() => updateVisibility())
    } else {
      el.dataset.mapPan = "reduced"
    }

    return () => {
      dead = true
      running = false
      clearDelay()
      cancelAnimationFrame(frame)
      releaseScroll()
      viewObserver?.disconnect()
      el.removeEventListener("scroll", syncEdges)
      el.removeEventListener("touchstart", onTouchStart)
      el.removeEventListener("touchmove", onTouchMove)
      el.removeEventListener("touchend", onTouchEnd)
      el.removeEventListener("touchcancel", onTouchEnd)
      el.removeEventListener("pointerdown", onPointerDown)
      el.removeEventListener("wheel", onWheel)
      window.removeEventListener("scroll", onPageScroll)
      window.removeEventListener("resize", updateVisibility)
      window.visualViewport?.removeEventListener("resize", updateVisibility)
      window.visualViewport?.removeEventListener("scroll", updateVisibility)
      if (stopPanRef.current === stopPan) stopPanRef.current = () => {}
    }
  }, [])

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
          className="overflow-x-auto overscroll-x-contain min-[1120px]:overflow-visible"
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
        <p className="mx-auto mt-3 max-w-md px-4 text-center text-sm font-semibold leading-snug tracking-wide text-[#F5C518] min-[1120px]:hidden">
          Swipe to explore where I lived and <span className="whitespace-nowrap">worked <span className="obr-swipe-hint inline-block">→</span></span>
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
