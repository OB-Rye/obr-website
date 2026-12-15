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

      <div className="mt-8 overflow-x-auto overscroll-x-contain sm:mt-10 min-[1120px]:overflow-visible">
        <div className="w-[1120px] min-[1120px]:w-full">
          <WorldMap />
        </div>
      </div>

      <dl className="mx-auto mt-8 grid max-w-5xl grid-cols-2 items-end gap-x-4 gap-y-9 px-4 sm:mt-11 sm:px-6 md:grid-cols-3 md:gap-8">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className={`flex flex-col text-center ${stat.wide ? "col-span-2 md:col-span-1" : ""}`}
          >
            <dt className="order-2 mt-2 text-[11px] font-medium uppercase tracking-[0.16em] text-slate-400 sm:text-xs">
              {stat.label}
            </dt>
            <dd className="order-1 text-4xl font-semibold leading-none tracking-tight sm:text-5xl">{stat.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
