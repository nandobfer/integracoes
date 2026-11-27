# Changelog

## 0.1.2

- O CSS do xterm entra sob demanda junto com o terminal: o `/react` importa no Node ESM sem loader de CSS.

## 0.1.1

- Imports `next/link.js` e `next/navigation.js`: o `dist` resolve no Node ESM (Vitest dos apps) sem inline.
- Entradas React sem treeshake: o `"use client"` fica no topo de cada arquivo do cliente.

## 0.1.0

- Primeira versão, extraída da central de Integrações do Opex (OPE-212).
- Contrato único de adaptador (definição pura, servidor e cliente), registro com caminhos próprios, caminhos legados, filhas e integrações dinâmicas.
- Servidor: resolvedor banco → ambiente → padrão, cofre AES-256-GCM compatível, serviço, teste de conexão, debug ao vivo, explorador OpenAPI, agendador com lease e roteador HTTP por ponto de montagem.
- Cliente: `IntegrationsProvider`, `IntegrationsCentral` (lista, página, editor padrão, abas, console de debug, explorador) com cópias próprias dos componentes de UI.
- Integrações comuns: Pusher/Soketi, SMTP, Storage S3, GitHub, Crons, API interna e Inteligência Artificial (8 provedores, chaveiro com rodízio e plano de cobrança, consumo, preços, PTAX, models.dev).
- Provedores customizados OpenAI compatible: vários, com página própria, modelos de `/models` mais os manuais e preço opcional por modelo.
- `/testing`: runtime em memória para os testes dos apps.
