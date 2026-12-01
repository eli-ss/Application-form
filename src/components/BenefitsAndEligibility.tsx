const BENEFITS = [
  {
    number: '01',
    title: 'Flexible Sales Opportunities',
    description:
      'Explore sales opportunities based on your availability and connections.',
  },
  {
    number: '02',
    title: 'Grow Your Network',
    description: 'Connect with customers, shops and local businesses.',
  },
  {
    number: '03',
    title: 'Business Partnership',
    description:
      'Participate in a sales partnership with UBAX under agreed sales terms.',
  },
];

export function BenefitsAndEligibility() {
  return (
    <>
      <section
        id="benefits"
        className="scroll-mt-20 border-b border-slate-200 bg-white py-14 sm:py-20"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Why Join UBAX Sales Network?
            </h2>
            <p className="mt-2.5 text-base text-slate-600">
              A straightforward sales partnership built around local distribution and
              practical terms.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3 lg:gap-8">
            {BENEFITS.map((benefit) => (
              <div
                key={benefit.number}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 sm:p-7"
              >
                <div>
                  <span className="font-mono text-sm font-medium tabular-nums text-blue-700">
                    {benefit.number}
                  </span>
                  <h3 className="mt-3 text-lg font-semibold text-slate-900">
                    {benefit.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
                    {benefit.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        id="eligibility"
        className="scroll-mt-20 border-b border-slate-200 bg-slate-50/50 py-14 sm:py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-xl border border-emerald-200/90 bg-emerald-50/50 p-6 sm:p-10">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-4">
                <p className="text-xs font-semibold text-emerald-800">
                  Partner Eligibility
                </p>
                <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  Who Can Apply?
                </h2>
              </div>
              <div className="lg:col-span-8">
                <p className="text-base leading-relaxed text-slate-700 sm:text-lg">
                  We welcome people who are interested in sales, customer
                  relationships, product promotion and distribution. Whether you have
                  previous sales experience or are motivated to learn, you can submit
                  your application for review.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
