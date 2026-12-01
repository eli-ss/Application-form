export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-slate-200 bg-white py-10">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div>
          <p className="text-base font-bold tracking-tight text-slate-900">
            UBAX Sales Network
          </p>
          <p className="mt-0.5 text-sm text-slate-600">UBAX Liquid Soap</p>
        </div>

        <p className="text-sm text-slate-500">
          &copy; {currentYear} UBAX Liquid Soap. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
