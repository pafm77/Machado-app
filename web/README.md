# Machado's Family — Web/PWA

Planeador familiar privado de 2027 (React, TypeScript, Vite, Firebase). Interface em `pt-PT`, tema Monochrome Dark.
Usa o mesmo projeto Firebase, a mesma base de dados e as mesmas regras (`../firestore.rules`) que a app Android.

## Desenvolvimento

```bash
cd web
cp .env.example .env.local   # preencher VITE_FIREBASE_API_KEY e VITE_FIREBASE_APP_ID
npm ci
npm run dev
```

## Testes

| Comando | O que testa | Requisitos |
|---|---|---|
| `npm test` | Lógica (datas, valores, PIN, exportações, cálculos) | — |
| `npm run test:rules` | Escritas reais da app contra `firestore.rules` | Java 21 |
| `npm run test:e2e` | Percurso completo com dois utilizadores, offline e cabeçalhos de produção | Java 21 e Chromium do Playwright |

Os testes usam só emuladores locais e dados fictícios (projeto `demo-machados`). No teste de browser o login Google é
substituído por uma credencial do emulador, num bloco que não entra na build de produção.

## Publicar na Vercel (plano Hobby)

1. **Settings → Build and Deployment → Root Directory: `web`.** O resto é lido de `web/vercel.json`.
2. **Settings → Environment Variables:** as variáveis de `.env.example`.
3. Fazer *Redeploy*.

## Login Google

1. Firebase Console → Authentication → Settings → **Authorized domains**: adicionar o domínio da Vercel.
2. Para o login funcionar no iPhone e na app instalada quando o popup é bloqueado:
   - Google Cloud Console → APIs e serviços → Credenciais → cliente OAuth "Web client":
     adicionar `https://O_TEU_DOMINIO/__/auth/handler` em **URIs de redirecionamento autorizados**;
   - só depois, na Vercel, mudar `VITE_FIREBASE_AUTH_DOMAIN` para `O_TEU_DOMINIO` e fazer *Redeploy*.

O `vercel.json` já reencaminha `/__/auth` para o Firebase. Se mudares de projeto Firebase, atualiza aí o endereço.
Os endereços de pré-visualização da Vercel não estão autorizados para login: usa o domínio de produção.

## Regras do Firestore

Esta versão não altera `firestore.rules`. Confirma na consola do Firebase que as regras publicadas na base de dados
`ai-studio-android-…` são iguais às do repositório.

## Dados

- Perfil da bebé: lê `baby_profile/current` (Android) ou, se não existir, `main` (Web anterior); grava em `current`.
- Responsável: `EU` é quem criou a família e `ELA` o segundo membro; a app mostra os nomes.

## Limitações

- Sem notificações em segundo plano (custo 0 €): usar a exportação `.ics`.
- O PIN bloqueia o ecrã; não cifra a cache offline do dispositivo.
- Terminar sessão apaga a cache offline (com outro separador aberto, pode ficar até ao próximo fecho de sessão).
