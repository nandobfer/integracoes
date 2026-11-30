import * as React from "react"

import { cn } from "../lib/utils"

const Card = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      "rounded-xl border bg-card text-card-foreground shadow",
      className
    )}
    {...props}
  />
))
Card.displayName = "Card"

const CardHeader = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex flex-col space-y-1.5 p-6", className)}
    {...props}
  />
))
CardHeader.displayName = "CardHeader"

type CardHeaderWithActionsProps = React.HTMLAttributes<HTMLDivElement> & {
  /** Ações do cabeçalho (botões, links); sem elas, só o bloco de texto. */
  actions?: React.ReactNode
}

/**
 * Cabeçalho com título/descrição e ações. Decide o leiaute pela largura do próprio card (container query):
 * estreito, empilha o texto na largura toda e as ações embaixo, dividindo a linha; a partir de `@md`,
 * texto à esquerda e ações à direita, no tamanho natural.
 */
const CardHeaderWithActions = React.forwardRef<HTMLDivElement, CardHeaderWithActionsProps>(
  ({ className, children, actions, ...props }, ref) => (
    <div ref={ref} data-slot="card-header-with-actions" className={cn("@container p-6", className)} {...props}>
      <div data-slot="card-header-layout" className="flex flex-col gap-3 @md:flex-row @md:items-start @md:justify-between">
        <div data-slot="card-header-text" className="min-w-0 space-y-1.5">
          {children}
        </div>
        {actions ? (
          <div data-slot="card-header-actions" className="flex flex-wrap gap-2 [&>*]:flex-1 @md:shrink-0 @md:[&>*]:flex-none">
            {actions}
          </div>
        ) : null}
      </div>
    </div>
  )
)
CardHeaderWithActions.displayName = "CardHeaderWithActions"

const CardTitle = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("font-semibold leading-none tracking-tight", className)}
    {...props}
  />
))
CardTitle.displayName = "CardTitle"

const CardDescription = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("text-sm text-muted-foreground", className)}
    {...props}
  />
))
CardDescription.displayName = "CardDescription"

const CardContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("p-6 pt-0", className)} {...props} />
))
CardContent.displayName = "CardContent"

const CardFooter = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex items-center p-6 pt-0", className)}
    {...props}
  />
))
CardFooter.displayName = "CardFooter"

export { Card, CardHeader, CardHeaderWithActions, CardFooter, CardTitle, CardDescription, CardContent }
