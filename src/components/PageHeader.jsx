export default function PageHeader({ title, subtitle, right }) {
  return (
    <header
      className="pad-safe-top mx-auto flex w-full max-w-md items-center justify-between px-5 pb-2 pt-4"
    >
      <div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-white">
          {title}
        </h1>
        {subtitle && <p className="mt-0.5 text-sm text-white/55">{subtitle}</p>}
      </div>
      {right}
    </header>
  );
}
