# Autenticação: abas e "Esqueci minha senha" (0.10.0)

O módulo `/auth` traz a configuração inteira da entrada e o fluxo de recuperação de senha. O app só injeta a conta e o
endereço da página de nova senha; Auth.js (ou outro login) e a sessão continuam no app.

## Editor em abas (`authClient()`)

| Aba | Conteúdo |
|---|---|
| `geral` | **Provedores de entrada** com um interruptor por provedor (`emailPasswordEnabled`, `googleEnabled`) e o card **Sessão** (`sessionMaxAgeDays`, `sessionUpdateAgeDays`). Sem o Google utilizável, e-mail e senha fica travado ligado, com o motivo |
| `google` | Client ID, Client secret e o **redirecionamento autorizado** (`<origem>/api/auth/callback/google`, com copiar) |
| `recuperacao` | Cards **Recuperação**, **Limites**, **E-mail** e **Textos das telas**, e o aviso quando o fluxo fica indisponível |
| `convite`, `confirmacao` | Convite por e-mail e Confirmação de cadastro (0.22.0): ver `auth-convite-e-confirmacao.md` |

`AUTH_TABS` e `AUTH_TAB_FIELDS` (definição pura) dizem que campo fica em que aba; as chaves de sempre não mudaram. Os
destaques dos guias do app: `auth.provedores`, `auth.sessao`, `auth.google` e `auth.recuperacao`.

## Campos do "Esqueci minha senha"

`passwordResetEnabled` (padrão ligado), `passwordResetTtlMinutes` (60, 5–1440), `passwordResetMaxPerEmailHour` (3, 1–20),
`passwordResetMaxPerIpHour` (20, 1–500), `passwordResetEndSessions` (ligado), `passwordResetEmailSubject`,
`passwordResetEmailBody` (variáveis `{{nome}}`, `{{link}}`, `{{validade}}`, `{{app}}`) e os textos das telas
(`passwordResetRequestTitle`, `…RequestDescription`, `…SentMessage`, `…FormTitle`, `…FormDescription`,
`…SuccessMessage`, `…InvalidMessage`). O remetente é o da integração SMTP.

**Disponível** só quando: ligado, entrada com e-mail e senha efetivamente ligada e SMTP com host
(`passwordResetAvailability`). Indisponível, as rotas respondem 404 `RESET_UNAVAILABLE` e
`getPasswordResetPublicSettings()` devolve `available: false` com o motivo.

## Servidor

```ts
authServer({
    passwordReset: {
        accounts: {
            findByEmail: async (email) => ({ id, email, name, active }) /* ou null */,
            // Faz o hash, grava e, com endSessions, encerra as sessões abertas. null: conta sumiu ou inativa.
            setPassword: async (id, password, { endSessions }) => ({ hadPassword }),
        },
        resetUrl: (token) => `${APP_URL}/reset-password?token=${token}`, // nunca do Host da requisição
        appName: "Meu App",
        passwordMinLength: 8,
        auditEntity: "Usuario",
    },
})
```

Rotas (montagem padrão, `/api/integrations/auth/password-reset/*`):

| Rota | Acesso | Resposta |
|---|---|---|
| `POST request {email}` | pública | sempre 202 `{ requested: true }` (e-mail desconhecido, conta inativa e limite atingido respondem igual, sem e-mail) |
| `POST verify {token}` | pública | `{ valid }` |
| `POST confirm {token, senha, confirmarSenha}` | pública | `{ reset: true }`; 400 `RESET_TOKEN_INVALID` (expirado, usado, conta inativa); 400 de validação |
| `GET smtp` | `view` da Autenticação | `{ configured }` (aviso da aba) |

- Pedidos em `auth_password_resets` (modelo `AuthPasswordReset`, trocável por `model` ou `store`): só hashes sha256 do
  token, do e-mail e do IP; todo pedido grava uma tentativa, para o limite contar também e-mails desconhecidos. TTL de 2 dias.
- Novo pedido e a redefinição invalidam os links pendentes da conta; o consumo é atômico.
- O e-mail sai pelo `sendEmail` do SMTP depois da resposta (`runAfterResponse`).
- Auditoria: `SOLICITAR_REDEFINICAO_SENHA` (`depois: { validadeMin }`) e `REDEFINIR_SENHA`
  (`antes: { senhaDefinida }`, `depois: { senhaDefinida: true, sessoesEncerradas }`). Token, hash, senha e e-mail em
  claro nunca vão para a auditoria nem para o log (e-mail mascarado). O app que valida as ações da auditoria precisa
  aceitar as duas.
- O teste de conexão informa o estado da recuperação e avisa quando ela fica indisponível.

## Telas públicas (`/auth/react`)

`ForgotPasswordForm` e `ResetPasswordForm` têm o fluxo, a validação (os mesmos schemas das rotas), os estados (enviado,
conferindo, link inválido com "Pedir um novo link", senha redefinida, erro com tentar novamente) e as animações. O app
passa os textos (`getPasswordResetPublicSettings().texts`), o cliente HTTP (`api`, o axios com `baseURL: "/api"`) e as
peças do seu design system por `slots` (`Frame`, `Heading`, `EmailField`, `PasswordField`, `SubmitButton`,
`ErrorMessage`, `Message`, `BackLink`); sem troca, valem as peças da biblioteca.
