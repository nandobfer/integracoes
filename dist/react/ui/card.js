"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import * as React from "react";
import { cn } from "../lib/utils.js";
const Card = React.forwardRef(({ className, ...props }, ref) => (_jsx("div", { ref: ref, className: cn("rounded-xl border bg-card text-card-foreground shadow", className), ...props })));
Card.displayName = "Card";
const CardHeader = React.forwardRef(({ className, ...props }, ref) => (_jsx("div", { ref: ref, className: cn("flex flex-col space-y-1.5 p-6", className), ...props })));
CardHeader.displayName = "CardHeader";
/**
 * Cabeçalho com título/descrição e ações. Decide o leiaute pela largura do próprio card (container query):
 * estreito, empilha o texto na largura toda e as ações embaixo, dividindo a linha; a partir de `@md`,
 * texto à esquerda e ações à direita, no tamanho natural.
 */
const CardHeaderWithActions = React.forwardRef(({ className, children, actions, ...props }, ref) => (_jsx("div", { ref: ref, "data-slot": "card-header-with-actions", className: cn("@container p-6", className), ...props, children: _jsxs("div", { "data-slot": "card-header-layout", className: "flex flex-col gap-3 @md:flex-row @md:items-start @md:justify-between", children: [_jsx("div", { "data-slot": "card-header-text", className: "min-w-0 space-y-1.5", children: children }), actions ? (_jsx("div", { "data-slot": "card-header-actions", className: "flex flex-wrap gap-2 [&>*]:flex-1 @md:shrink-0 @md:[&>*]:flex-none", children: actions })) : null] }) })));
CardHeaderWithActions.displayName = "CardHeaderWithActions";
const CardTitle = React.forwardRef(({ className, ...props }, ref) => (_jsx("div", { ref: ref, className: cn("font-semibold leading-none tracking-tight", className), ...props })));
CardTitle.displayName = "CardTitle";
const CardDescription = React.forwardRef(({ className, ...props }, ref) => (_jsx("div", { ref: ref, className: cn("text-sm text-muted-foreground", className), ...props })));
CardDescription.displayName = "CardDescription";
const CardContent = React.forwardRef(({ className, ...props }, ref) => (_jsx("div", { ref: ref, className: cn("p-6 pt-0", className), ...props })));
CardContent.displayName = "CardContent";
const CardFooter = React.forwardRef(({ className, ...props }, ref) => (_jsx("div", { ref: ref, className: cn("flex items-center p-6 pt-0", className), ...props })));
CardFooter.displayName = "CardFooter";
export { Card, CardHeader, CardHeaderWithActions, CardFooter, CardTitle, CardDescription, CardContent };
