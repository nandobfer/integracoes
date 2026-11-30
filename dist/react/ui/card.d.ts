import * as React from "react";
declare const Card: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLDivElement> & React.RefAttributes<HTMLDivElement>>;
declare const CardHeader: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLDivElement> & React.RefAttributes<HTMLDivElement>>;
/**
 * Cabeçalho com título/descrição e ações. Decide o leiaute pela largura do próprio card (container query):
 * estreito, empilha o texto na largura toda e as ações embaixo, dividindo a linha; a partir de `@md`,
 * texto à esquerda e ações à direita, no tamanho natural.
 */
declare const CardHeaderWithActions: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLDivElement> & {
    /** Ações do cabeçalho (botões, links); sem elas, só o bloco de texto. */
    actions?: React.ReactNode;
} & React.RefAttributes<HTMLDivElement>>;
declare const CardTitle: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLDivElement> & React.RefAttributes<HTMLDivElement>>;
declare const CardDescription: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLDivElement> & React.RefAttributes<HTMLDivElement>>;
declare const CardContent: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLDivElement> & React.RefAttributes<HTMLDivElement>>;
declare const CardFooter: React.ForwardRefExoticComponent<React.HTMLAttributes<HTMLDivElement> & React.RefAttributes<HTMLDivElement>>;
export { Card, CardHeader, CardHeaderWithActions, CardFooter, CardTitle, CardDescription, CardContent };
