import { useState } from 'react'

type Theme = 'system' | 'light' | 'dark'

const colors = [
  {
    name: 'Cream',
    token: 'cream',
    className: 'bg-cream',
    light: '#FFF6E9',
    dark: '#1F1B2E',
  },
  {
    name: 'Ink',
    token: 'ink',
    className: 'bg-ink',
    light: '#2B2118',
    dark: '#F6EDE0',
  },
  {
    name: 'Tabby orange',
    token: 'tabby',
    className: 'bg-tabby',
    light: '#FFA94D',
    dark: '#FFB86B',
  },
  {
    name: 'Nose pink',
    token: 'nose',
    className: 'bg-nose',
    light: '#FF8FA3',
    dark: '#FF8FA3',
  },
  {
    name: 'Mint',
    token: 'mint',
    className: 'bg-mint',
    light: '#7BD8A6',
    dark: '#7BD8A6',
  },
  {
    name: 'Lavender',
    token: 'lavender',
    className: 'bg-lavender',
    light: '#B7A8FF',
    dark: '#B7A8FF',
  },
  {
    name: 'Hiss red',
    token: 'hiss',
    className: 'bg-hiss',
    light: '#FF6B6B',
    dark: '#FF6B6B',
  },
]

function App() {
  const [theme, setTheme] = useState<Theme>('system')

  function changeTheme(nextTheme: Theme) {
    setTheme(nextTheme)
    if (nextTheme === 'system')
      document.documentElement.removeAttribute('data-theme')
    else document.documentElement.dataset.theme = nextTheme
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-8 px-5 py-10 sm:px-8">
      <header className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="mb-1 text-sm font-bold uppercase tracking-[0.18em] text-ink/65">
            Foundation · color & type
          </p>
          <h1 className="font-heading text-5xl font-semibold tracking-tight sm:text-6xl">
            CatNap
          </h1>
        </div>
        <label className="flex items-center gap-3 rounded-full border-2 border-ink bg-cream px-4 py-2 font-bold shadow-[2px_2px_0_var(--ink)]">
          <span>Theme</span>
          <select
            aria-label="Theme"
            value={theme}
            onChange={(event) => changeTheme(event.target.value as Theme)}
            className="cursor-pointer bg-transparent outline-none"
          >
            <option value="system">System</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </label>
      </header>

      <section aria-labelledby="palette-heading" className="space-y-4">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-ink/65">
            01 / Palette
          </p>
          <h2
            id="palette-heading"
            className="font-heading text-2xl font-semibold"
          >
            Colors that feel like home
          </h2>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {colors.map((color) => (
            <article
              key={color.token}
              className="overflow-hidden rounded-2xl border-2 border-ink bg-cream shadow-[3px_3px_0_var(--ink)]"
            >
              <div className={`h-20 ${color.className}`} />
              <div className="p-3">
                <h3 className="font-heading text-lg leading-tight">
                  {color.name}
                </h3>
                <p className="text-xs text-ink/70">{color.token}</p>
                <p className="mt-2 font-mono text-xs">
                  Light {color.light}
                  <br />
                  Dark&nbsp; {color.dark}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="type-heading" className="space-y-4">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-ink/65">
            02 / Type
          </p>
          <h2 id="type-heading" className="font-heading text-2xl font-semibold">
            A friendly little type pair
          </h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <article className="rounded-3xl border-[2.5px] border-ink bg-tabby p-5 shadow-[3px_3px_0_var(--ink)]">
            <p className="mb-2 text-xs font-extrabold uppercase tracking-widest">
              Fredoka · headings & numbers
            </p>
            <p className="font-heading text-3xl font-semibold">
              Time for a catnap
            </p>
            <p className="font-heading text-5xl font-semibold">4h 12m</p>
          </article>
          <article className="rounded-3xl border-[2.5px] border-ink bg-cream p-5 shadow-[3px_3px_0_var(--ink)]">
            <p className="mb-2 text-xs font-extrabold uppercase tracking-widest">
              Nunito · body
            </p>
            <p className="text-lg">
              Every account gets a cozy little place to rest. Clear, warm, and
              easy to read.
            </p>
          </article>
        </div>
      </section>

      <section aria-labelledby="components-heading" className="space-y-4">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-ink/65">
            03 / Components
          </p>
          <h2
            id="components-heading"
            className="font-heading text-2xl font-semibold"
          >
            Stickers, with a purpose
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-5 rounded-3xl border-[2.5px] border-ink bg-lavender p-6 shadow-[3px_3px_0_var(--ink)] sm:p-8">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-extrabold uppercase tracking-widest">
              Sticker card
            </p>
            <p className="font-heading text-2xl font-semibold">
              Bold outline, soft corners, happy shadow.
            </p>
          </div>
          <button
            type="button"
            className="rounded-2xl border-[2.5px] border-ink bg-tabby px-5 py-3 font-extrabold shadow-[3px_3px_0_var(--ink)] transition-transform hover:-translate-y-0.5 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
          >
            Primary button
          </button>
          <button
            type="button"
            className="rounded-2xl border-[2.5px] border-ink bg-cream px-5 py-3 font-extrabold shadow-[3px_3px_0_var(--ink)] transition-transform hover:-translate-y-0.5 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
          >
            Secondary button
          </button>
        </div>
      </section>

      <footer className="pt-1 text-sm font-semibold text-ink/60">
        Phase 0 · foundations
      </footer>
    </main>
  )
}

export default App
