import Link from "next/link"

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center px-6 py-16">
      <p className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">404</p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight">Page not found</h1>
      <p className="mt-4 leading-7 text-muted-foreground">
        That LivePageCrafter address does not exist. You can return to the home page or open the visual
        page builder.
      </p>
      <nav className="mt-6 flex gap-5">
        <Link className="underline underline-offset-4" href="/">LivePageCrafter home</Link>
        <Link className="underline underline-offset-4" href="/try">Open builder</Link>
      </nav>
    </main>
  )
}
