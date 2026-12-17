"use client"

import { useEffect, useRef, useState } from "react"

const LINKEDIN_URL = "https://www.linkedin.com/in/bentrye/"
const NORWEGIAN_SITE = "https://olebentrye.no"

const services = [
  { label: "Seminars", href: "/#seminars" },
  { label: "Coaching", href: "/#coaching" },
  { label: "Consulting", href: "/#consulting" },
]

function LinkedInIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  )
}

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [servicesOpen, setServicesOpen] = useState(false)
  const servicesRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      setServicesOpen(false)
      setMenuOpen(false)
    }
    const onPointer = (event: MouseEvent) => {
      if (!servicesRef.current?.contains(event.target as Node)) setServicesOpen(false)
    }
    document.addEventListener("keydown", onKey)
    document.addEventListener("mousedown", onPointer)
    return () => {
      document.removeEventListener("keydown", onKey)
      document.removeEventListener("mousedown", onPointer)
    }
  }, [])

  const closeMenus = () => {
    setMenuOpen(false)
    setServicesOpen(false)
  }

  return (
    <nav className="fixed top-0 left-0 right-0 z-[999999] border-0 bg-gradient-to-b from-black/80 via-black/55 to-transparent shadow-none outline-none ring-0 backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-3 py-3 sm:px-6 sm:py-4">
        <div className="flex items-center justify-between gap-2 sm:gap-3">
          <a href="/" className="flex shrink-0 items-center gap-1.5 sm:gap-3">
            <img src="/logos/obr-mark.svg" alt="" className="h-8 w-auto shrink-0 sm:h-11" />
            <span className="whitespace-nowrap text-[12px] font-bold tracking-tight text-white sm:text-base lg:text-[19.44px]">
              Ole Bent Rye
            </span>
          </a>

          <div className="hidden items-center lg:flex">
            <a
              href={NORWEGIAN_SITE}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Å leve livet i alle fargar, opens his Norwegian site in a new tab"
              className="mr-8 inline-flex items-baseline gap-1 whitespace-nowrap text-[16.8px] font-semibold text-[#F5C518] transition-colors hover:text-[#FFE58A]"
            >
              <span aria-hidden="true">Å leve livet i alle fargar</span>
              <span aria-hidden="true" className="text-[0.95em] leading-none">
                ↗
              </span>
            </a>

            <div className="flex items-center gap-6">
              <div
                ref={servicesRef}
                className="relative"
                onMouseEnter={() => setServicesOpen(true)}
                onMouseLeave={() => setServicesOpen(false)}
              >
                <button
                  type="button"
                  className="flex items-center gap-1 text-[16.8px] font-medium text-white transition-colors hover:text-white/80"
                  aria-expanded={servicesOpen}
                  aria-haspopup="true"
                  onClick={() => setServicesOpen((open) => !open)}
                >
                  Services
                  <svg className={`h-3.5 w-3.5 transition-transform ${servicesOpen ? "rotate-180" : ""}`} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                    <path
                      fillRule="evenodd"
                      d="M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                      clipRule="evenodd"
                    />
                  </svg>
                </button>
                {servicesOpen && (
                  <div className="absolute left-0 top-full z-10 min-w-[11.5rem] pt-2">
                    <div className="rounded-xl bg-[#081422] py-1.5 shadow-[0_12px_30px_rgba(0,0,0,0.4)] ring-1 ring-white/10">
                      {services.map((item) => (
                        <a
                          key={item.href}
                          href={item.href}
                          className="block px-4 py-2 text-sm text-white transition-colors hover:bg-white/10 hover:text-[#F5C518]"
                          onClick={closeMenus}
                        >
                          {item.label}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <a href="/about" className="whitespace-nowrap text-[16.8px] font-medium text-white transition-colors hover:text-white/80">
                About Me
              </a>
              <a href="/contact" className="whitespace-nowrap text-[16.8px] font-medium text-white transition-colors hover:text-white/80">
                Contact
              </a>
              <a
                href={LINKEDIN_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn"
                className="text-white transition-colors hover:text-white/80"
              >
                <LinkedInIcon className="h-5 w-5" />
              </a>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3 lg:hidden">
            <a
              href={NORWEGIAN_SITE}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Å leve livet i alle fargar, opens his Norwegian site in a new tab"
              className="inline-flex min-h-11 items-center whitespace-nowrap text-[12px] font-semibold leading-none text-[#F5C518] transition-colors hover:text-[#FFE58A] min-[375px]:text-[13px]"
            >
              <span aria-hidden="true">Å leve livet i alle fargar</span>
              <span aria-hidden="true" className="ml-0.5 text-[0.95em]">
                ↗
              </span>
            </a>
            <button
              type="button"
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/15 text-white"
              aria-expanded={menuOpen}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                {menuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 6l12 12M18 6L6 18" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="mt-3 flex flex-col rounded-2xl bg-[#081422]/95 p-2 lg:hidden">
            <button
              type="button"
              className="flex items-center justify-between px-3 py-3 text-left text-base font-medium text-white"
              aria-expanded={servicesOpen}
              onClick={() => setServicesOpen((open) => !open)}
            >
              Services
              <svg className={`h-4 w-4 transition-transform ${servicesOpen ? "rotate-180" : ""}`} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path
                  fillRule="evenodd"
                  d="M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
            {servicesOpen &&
              services.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="px-6 py-2 text-sm text-white/90"
                  onClick={closeMenus}
                >
                  {item.label}
                </a>
              ))}
            <a href="/about" className="px-3 py-3 text-base font-medium text-white" onClick={closeMenus}>
              About Me
            </a>
            <a href="/contact" className="px-3 py-3 text-base font-medium text-white" onClick={closeMenus}>
              Contact
            </a>
            <a
              href={LINKEDIN_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn"
              className="inline-flex w-fit px-3 py-3 text-white"
              onClick={closeMenus}
            >
              <LinkedInIcon className="h-5 w-5" />
            </a>
          </div>
        )}
      </div>
    </nav>
  )
}
