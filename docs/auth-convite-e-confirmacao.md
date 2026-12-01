# Autenticação: "Convite por e-mail" e "Confirmação de cadastro" (0.20.0)

Duas abas novas no editor da Autenticação e dois e-mails com a marca do app (cor primária e logo do Tema). O app cria
as contas e decide quando chamar cada envio; a biblioteca guarda a configuração, o texto dos e-mails, os links de uso
único do convite e a tela pública onde a pessoa define a senha.

## Abas (`authClient()`)

| Aba | Conteúdo |
|---|---|
| `convite` | Cards **Convite** (`inviteEnabled`, `inviteTtlHours`: padrão 168 h, de 1 a 720), **E-mail** (`inviteEmailSubject`, `inviteEmailBody`, `inviteEmailButton`), **Textos da tela** (`inviteFormTitle`, `inviteFormDescription`, `inviteSuccessMessage`, `inviteInvalidMessage`) e **Pré-visualização** |
| `confirmacao` | Cards **Confirmação** (`signupEmailEnabled`), **E-mail** (`signupEmailSubject`, `signupEmailBody`, `signupEmailButton`) e **Pré-visualização** |

- Variáveis do convite: `{{nome}}`, `{{email}}`, `{{link}}`, `{{validade}}`, `{{app}}` e `{{convidadoPor}}`. Da
  confirmação: `{{nome}}`, `{{email}}`, `{{link}}` (tela de entrada) e `{{app}}`. Linha em branco separa parágrafos.
- O texto do botão pode ficar vazio (o e-mail fica só com o link no texto). Sem `{{link}}` no corpo, o botão continua
  levando ao link.
- A pré-visualização renderiza o rascunho num `iframe` com `sandbox` (sem scripts), com dados de exemplo e a marca
  devolvida por `GET /api/integrations/auth/emails/status` (`view` da Autenticação: `{ smtpConfigured, brand,
  inviteConfigured, signupEmailConfigured }`). A rota só existe quando o app liga um dos e-mails; sem ela, as abas
  avisam que o app não liga este e-mail.
- Avisos visíveis na aba: SMTP sem host (com o atalho para a integração SMTP), e-mail e senha desligado (só convite) e
  app que não liga o e-mail. Destaques dos guias: `auth.convite` e `auth.confirmacao`.

## Layout com a marca (`renderBrandedEmail`)

Cabeçalho com o logo (`EmailBrand.logoUrl`, URL absoluta) ou, sem logo, o nome do app na cor primária; filete e botão
na cor primária, texto do botão branco ou quase preto pelo contraste (`buttonTextColor`). Logo em SVG é descartado
(`emailLogoUrl`), porque Gmail e Outlook bloqueiam SVG: o app que quer o logo no e-mail envia PNG no Tema. O texto
configurado é sempre escapado.

## Servidor

```ts
authServer({
    emails: {
        appName: "Meu App",
        // Lido a cada envio; falha cai na marca neutra (só o nome do app).
        brand: async () => ({ appName: "Meu App", primaryColor: "#603e4b", logoUrl: "https://app/brand/logo.png" }),
    },
    invite: {
        accounts: {
            findById: async (id) => ({ id, email, name, active }) /* ou null */,
            setPassword: async (id, password, { endSessions }) => ({ hadPassword }) /* null: conta sumiu ou inativa */,
        },
        inviteUrl: (token) => `${APP_URL}/convite?token=${token}`, // nunca do Host da requisição
        passwordMinLength: 8,
    },
    signupEmail: { signInUrl: `${APP_URL}/sign-in` },
})
```

| Função | O que faz |
|---|---|
| `getInviteAvailability()` | `{ available, reason }`: `disabled` (desligado ou app sem `invite`), `email-password-off`, `smtp-missing`. Nunca lança |
| `inviteUnavailableMessage(reason)` | Texto pronto para a tela |
| `sendInvite({ accountId, invitedBy, invitedByName })` | Invalida os convites pendentes da conta, grava o novo (só o sha256) e envia **na hora**. Nunca lança por falha de envio: `{ sent: false, reason }` com o motivo legível (e o link que não saiu é invalidado) |
| `getInvitePublicSettings()` | `{ acceptable, passwordMinLength, texts }` para a página pública |
| `getSignupEmailAvailability()` / `signupEmailUnavailableMessage(reason)` | `disabled` ou `smtp-missing` |
| `sendSignupConfirmation({ accountId, name, email, actorId })` | Envia a confirmação na hora; `{ sent }` ou `{ sent: false, reason }`. Nunca lança |

Rotas públicas do convite (`/api/integrations/auth/invite/*`, só com `invite`):

| Rota | Resposta |
|---|---|
| `POST verify {token}` | `{ valid }`; 404 `INVITE_UNAVAILABLE` se o app não liga o convite ou e-mail e senha está desligado |
| `POST accept {token, senha, confirmarSenha}` | `{ accepted: true }`; 400 `INVITE_TOKEN_INVALID` (vencido, usado, conta inativa); 400 de validação |

- Convites em `auth_invites` (modelo `AuthInvite`, trocável por `model` ou `store`): só o hash do token; TTL de 2 dias
  depois de vencer. O aceite consome o link de forma atômica e invalida os outros convites da conta. Aceitar não
  depende do SMTP (um convite já enviado vale mesmo com o SMTP fora).
- Auditoria: `ENVIAR_CONVITE` (`depois: { validadeHoras }`), `ACEITAR_CONVITE` (`antes/depois: { senhaDefinida }`) e
  `ENVIAR_CONFIRMACAO_CADASTRO`. Token, senha e e-mail em claro nunca vão para a auditoria nem para o log. O app que
  valida as ações da auditoria precisa aceitar as três.
- O teste de conexão informa o estado do convite e da confirmação quando o app liga cada um.

## Tela pública (`/auth/react`)

`AcceptInviteForm` confere o link, mostra senha + confirmação (o mesmo schema da rota), "Senha definida" com o caminho
para a entrada, link inválido com a mensagem configurada e erro com tentar novamente. Usa as mesmas peças (`slots`) e o
mesmo cliente HTTP (`api`) do "Esqueci minha senha".
