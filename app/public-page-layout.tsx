import type { ReactNode } from "react"
import Link from "next/link"

export function PublicPageLayout({
  title,
  children,
}: Readonly<{
  title: string
  children: ReactNode
}>) {
  return (
    <main className="min-h-screen bg-background px-6 py-8 text-foreground">
      <div className="mx-auto max-w-3xl">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b pb-5">
          <Link className="font-semibold" href="/">LivePageCrafter</Link>
          <nav className="flex flex-wrap gap-4 text-sm text-muted-foreground" aria-label="Primary">
            <Link href="/try">Builder</Link>
            <Link href="/about">About</Link>
            <Link href="/contact">Contact</Link>
            <Link href="/privacy">Privacy</Link>
          </nav>
        </header>
        <article className="space-y-5 py-12">
          <h1 className="text-4xl font-semibold tracking-tight">{title}</h1>
          {children}
        </article>
        <footer className="border-t py-6 text-sm text-muted-foreground">
          <Link className="underline underline-offset-4" href="/">Return to LivePageCrafter</Link>
        </footer>
      </div>
    </main>
  )
}
