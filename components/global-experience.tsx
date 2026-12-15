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

function MapScroller() {
  const scrollerRef = useRef<HTMLDivElement>(null)
  const [canScroll, setCanScroll] = useState(false)
  const [hint, setHint] = useState(true)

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
    let expected = el.scrollLeft

    const stop = () => {
      if (stopped) return
      stopped = true
      cancelAnimationFrame(frame)
      setHint(false)
    }

    const onScroll = () => {
      if (Math.abs(el.scrollLeft - expected) > 3) stop()
    }

    el.addEventListener("pointerdown", stop)
    el.addEventListener("wheel", stop, { passive: true })
    el.addEventListener("touchstart", stop, { passive: true })
    el.addEventListener("keydown", stop)
    el.addEventListener("scroll", onScroll, { passive: true })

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
          const eased = 0.5 - 0.5 * Math.cos(Math.PI * p)
          next = eased * max
        } else if (elapsed < outward + pause) {
          next = max
        } else if (elapsed < outward + pause + back) {
          const p = (elapsed - outward - pause) / back
          const eased = 0.5 - 0.5 * Math.cos(Math.PI * p)
          next = max * (1 - eased)
        } else {
          expected = 0
          el.scrollLeft = 0
          return
        }
        expected = next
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
        { threshold: 0.45 },
      )
      viewObserver.observe(el)
    }

    return () => {
      stopped = true
      cancelAnimationFrame(frame)
      viewObserver?.disconnect()
      el.removeEventListener("pointerdown", stop)
      el.removeEventListener("wheel", stop)
      el.removeEventListener("touchstart", stop)
      el.removeEventListener("keydown", stop)
      el.removeEventListener("scroll", onScroll)
    }
  }, [canScroll])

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
        {canScroll && (
          <>
            <div className="pointer-events-none absolute inset-y-0 left-0 w-5 bg-gradient-to-r from-[#081422] to-transparent min-[1120px]:hidden" />
            <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-[#081422] to-transparent min-[1120px]:hidden" />
          </>
        )}
      </div>
      {canScroll && hint && (
        <p className="mt-2 flex items-center justify-end gap-1.5 px-4 text-[11px] font-medium tracking-wide text-[#F5C518] min-[1120px]:hidden">
          <span>Swipe to explore</span>
          <span className="obr-swipe-hint inline-block" aria-hidden="true">
            →
          </span>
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
