"use client"

import { useEffect, useRef, useState, type ElementType, type ReactNode } from "react"
import { Button } from "@/components/ui/button"

const paths = [
  {
    number: "01",
    title: "Seminars",
    image: "/paths/path-seminars.jpg",
    alt: "Ole Bent Rye facing the camera and speaking into a microphone.",
    position: "center 20%",
    description:
      "High-energy, practical sessions that give leaders and teams the tools to navigate culture with confidence.",
  },
  {
    number: "02",
    title: "Coaching",
    image: "/paths/path-coaching.jpg",
    alt: "Ole Bent Rye talking with a woman at a desk, holding a cup.",
    position: "40% 25%",
    description:
      "Tailored one-to-one or small-group guidance to sharpen your cultural intelligence and leadership edge.",
  },
  {
    number: "03",
    title: "Consulting",
    image: "/paths/path-consulting.jpg",
    alt: "Ole Bent Rye standing beside a screen, presenting to a full room.",
    position: "center 15%",
    description:
      "Deep partnership to solve cross-border challenges, align teams, and unlock global opportunities.",
  },
]

function Reveal({
  as,
  children,
  className = "",
  delay = 0,
}: {
  as?: ElementType
  children: ReactNode
  className?: string
  delay?: number
}) {
  const Tag = as ?? "div"
  const ref = useRef<HTMLElement>(null)
  const [state, setState] = useState<"visible" | "wait" | "show">("visible")

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    setState("wait")
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        setState("show")
        observer.disconnect()
      },
      { threshold: 0.22, rootMargin: "0px 0px -6% 0px" },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const hidden = state === "wait"
  return (
    <Tag
      ref={ref}
      style={{ transitionDelay: state === "show" ? `${delay}ms` : "0ms" }}
      className={`motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none ${
        hidden ? "translate-y-4 opacity-0" : "translate-y-0 opacity-100"
      } transition duration-700 ease-out ${className}`}
    >
      {children}
    </Tag>
  )
}

export function CulturalPaths() {
  return (
    <section className="relative bg-[#f7f4ef] pb-20 sm:pb-28">
      <div aria-hidden="true" className="h-20 bg-gradient-to-b from-[#081422] to-[#f7f4ef] sm:h-28" />

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <h2 className="mx-auto max-w-4xl text-center text-[calc(2.25rem*0.88)] font-black leading-[1.08] tracking-tight sm:text-[calc(3rem*0.88)] lg:text-[calc(3.75rem*0.88)]">
          <Reveal as="span" className="block text-[#081422]">
            <span className="lg:whitespace-nowrap">Cultural barriers kill</span>{" "}
            <br className="sm:hidden" />
            <br className="hidden lg:inline" />
            deals and teams.
          </Reveal>
          <Reveal as="span" delay={280} className="mt-4 block text-cyan-700 sm:mt-5">
            Cultural intelligence <br className="sm:hidden" />
            builds trust and <br className="sm:hidden" />
            drives results.
          </Reveal>
        </h2>

        <div className="mx-auto mt-16 max-w-3xl text-center sm:mt-20">
          <Reveal>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-cyan-700 sm:text-sm">
              How I can help
            </p>
            <h3 className="mt-3 text-2xl font-bold tracking-tight text-[#081422] sm:text-3xl lg:text-4xl">
              Turn Culture into Your <br className="sm:hidden" />
              Competitive Edge
            </h3>
          </Reveal>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 sm:mt-12 lg:grid-cols-3 lg:gap-7">
          {paths.map((path, index) => (
            <Reveal key={path.title} delay={index * 140}>
              <article
                id={path.title.toLowerCase()}
                className="group relative scroll-mt-28 rounded-3xl shadow-[0_16px_40px_rgba(8,20,34,0.12)] transition duration-500 motion-reduce:transition-none motion-reduce:lg:hover:translate-y-0 lg:hover:-translate-y-2 lg:hover:shadow-[0_22px_50px_rgba(8,20,34,0.18),0_0_0_1px_#F5C518,0_0_28px_rgba(245,197,24,0.45)]"
              >
                <div className="relative h-[26rem] overflow-hidden rounded-3xl sm:h-[28rem]">
                  <img
                    src={path.image}
                    alt={path.alt}
                    style={{ objectPosition: path.position }}
                    className="absolute inset-0 h-full w-full object-cover [filter:contrast(1.08)_saturate(1.12)_sepia(0.08)] transition duration-700 motion-reduce:transition-none motion-reduce:lg:group-hover:scale-100 lg:group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-[linear-gradient(to_top,#081422_0%,rgba(8,20,34,0.9)_18%,rgba(8,20,34,0.28)_46%,transparent_68%)]"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 shadow-[inset_0_0_54px_rgba(8,20,34,0.28)]"
                  />
                  <div className="relative flex h-full flex-col justify-end p-7 text-left text-white sm:p-8">
                    <p className="text-4xl font-semibold tracking-tight text-[#F5C518]">{path.number}</p>
                    <h4 className="mt-2 text-3xl font-bold">{path.title}</h4>
                    <p className="mt-3 max-w-sm text-base leading-relaxed text-white/90">{path.description}</p>
                  </div>
                </div>
              </article>
            </Reveal>
          ))}
        </div>

        <div className="mx-auto mt-16 max-w-3xl text-center sm:mt-20">
          <Reveal>
            <p className="text-2xl font-bold leading-snug tracking-tight text-[#081422] sm:text-3xl lg:text-4xl">
              Ready to strengthen your <br className="sm:hidden" />
              <span className="text-cyan-700">global business?</span>
            </p>
            <div className="mt-8">
              <a href="/contact">
                <Button
                  size="lg"
                  className="border-0 bg-[#F5C518] px-6 py-3 text-base font-bold tracking-wide text-[#081422] shadow-[0_8px_22px_rgba(8,20,34,0.32)] transition-colors duration-200 hover:bg-[#E8B40E] sm:px-12 sm:py-6 sm:text-lg rounded-full"
                >
                  Book a Free Strategy Call
                </Button>
              </a>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
