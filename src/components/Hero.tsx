import { ArrowDown, Check } from 'lucide-react';

interface HeroProps {
  onApplyClick: () => void;
}

const PARTNERSHIP_HIGHLIGHTS = [
  {
    label: 'Product Line',
    value: 'UBAX Liquid Soap Products',
  },
  {
    label: 'Partnership Models',
    value: 'Independent Partner · Wholesale · Area Rep',
  },
  {
    label: 'Time Commitment',
    value: 'Flexible weekly hours based on agreed terms',
  },
  {
    label: 'Application Review',
    value: 'Direct follow-up by phone upon review',
  },
];

export function Hero({ onApplyClick }: HeroProps) {
  return (
    <section
      id="top"
      className="border-b border-slate-200 bg-white py-14 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch lg:gap-12">
          <div className="flex flex-col justify-center lg:col-span-7">
            <p className="text-sm font-semibold text-blue-700">
              UBAX Liquid Soap · Partner Recruitment
            </p>
            <h1 className="mt-3 text-balance text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.25rem] lg:leading-[1.12]">
              Become a UBAX Sales Partner
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              We are expanding our sales network and looking for motivated individuals
              who want to help bring UBAX liquid soap products to more customers.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onApplyClick}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-blue-700 px-6 py-3 text-base font-semibold text-white transition-colors duration-150 hover:bg-blue-800 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 cursor-pointer"
              >
                <span>Apply Now</span>
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </button>
              <a
                href="#benefits"
                className="inline-flex min-h-[46px] items-center justify-center rounded-lg border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-slate-700 transition-colors duration-150 hover:border-slate-300 hover:bg-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
              >
                Learn More
              </a>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="flex h-full flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-6 sm:p-8">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Partnership Summary
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Key details about working with the UBAX distribution network.
                </p>

                <dl className="mt-6 divide-y divide-slate-200/80 border-t border-slate-200/80">
                  {PARTNERSHIP_HIGHLIGHTS.map((item) => (
                    <div key={item.label} className="py-3.5">
                      <dt className="text-xs font-medium text-slate-500">
                        {item.label}
                      </dt>
                      <dd className="mt-1 flex items-start gap-2 text-sm font-medium text-slate-900">
                        <Check
                          className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
                          aria-hidden="true"
                        />
                        <span>{item.value}</span>
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              <p className="mt-4 border-t border-slate-200/80 pt-4 text-xs leading-relaxed text-slate-500">
                All partnership terms are agreed directly with UBAX management after
                application review.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
