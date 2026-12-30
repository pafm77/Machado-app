# Machado's Family — Versão Web (PWA)

Versão Web/PWA isolada na pasta `web/` que partilha a **mesma conta Google, o mesmo projeto Firebase (`gen-lang-client-0344382328`) e as mesmas regras de segurança Firestore** que a aplicação Android nativa — sem alterar o projeto Android.

Segue as **Diretrizes Permanentes V2.0**:
- **Monochrome Dark permanente** (`#090909`, `#141414`, `#1E1E1E`, `#292929`, `#404040`, `#737373`, `#A3A3A3`, `#E5E5E5`, `#FFFFFF`).
- **Orçamento adicional: 0 €** (sem Gemini/IA, sem Cloud Functions Blaze, sem serviços pagos).
- **Português de Portugal (`pt-PT`)**.
- **Logótipo aprovado** em `public/icons/`.

## 1. Desenvolvimento local

```bash
cd web
cp .env.example .env.local
# Preenche os valores da tua Web App no Firebase Console
npm install
npm run dev
```

## 2. Publicar gratuitamente na Vercel (`*.vercel.app`)

1. Envia este repositório para o GitHub (`https://github.com/pafm77/Machado-app`).
2. Na [Vercel](https://vercel.com/), escolhe **Add New → Project** e importa o repositório.
3. Nas definições de build:
   - **Root Directory**: `web`
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Em **Environment Variables**, adiciona as 7 variáveis indicadas em `.env.example`:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID` (`gen-lang-client-0344382328`)
   - `VITE_FIREBASE_STORAGE_BUCKET` (`gen-lang-client-0344382328.firebasestorage.app`)
   - `VITE_FIREBASE_MESSAGING_SENDER_ID` (`427843255801`)
   - `VITE_FIREBASE_APP_ID` (obtido em Firebase Console → Project Settings → Your apps → Web)
   - `VITE_FIREBASE_DATABASE_ID` (`ai-studio-android-2a596601-5f01-48b6-bcca-188a072e34fb`)
5. Clica em **Deploy**.

> **Passo obrigatório para o login Google funcionar:**  
> Vai a **Firebase Console → Authentication → Settings → Authorized domains** e adiciona o domínio gerado pela Vercel (ex.: `machados-family.vercel.app`).

## 3. Alternativa gratuita: Firebase Hosting (`*.web.app`)

Com o Firebase CLI autenticado:

```bash
cd web
npm run build
firebase init hosting   # aponta public para dist e ativa SPA rewrite
firebase deploy --only hosting
```

## 4. Instalar no telemóvel (PWA)

- **Android (Chrome)**: abre o link → menu `⋮` → **Instalar aplicação** / **Adicionar ao ecrã principal**.
- **iPhone (Safari)**: abre o link → botão **Partilhar** → **Adicionar ao ecrã principal**.

## 5. Segurança e limitações desta v1 Web

- As chaves `VITE_FIREBASE_*` são lidas apenas por variáveis de ambiente (nunca guardadas no código).
- O acesso por **telemóvel + PIN de 4 dígitos** é uma proteção local adicional com **Web Crypto PBKDF2-SHA256 (120 000 iterações + salt)** e bloqueio automático após 5 minutos em segundo plano; nunca guarda PIN em texto simples.
- **Notificações push em segundo plano** não estão ativas na Web v1 para manter o custo em **0 €** (sem Cloud Functions pagas); os lembretes surgem na app e podem ser exportados em `.ics` para o calendário do telemóvel.
