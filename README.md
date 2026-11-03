# Scramblee (mobile)

App mobile do Scramblee (nutrição + treino), em Expo/React Native, consumindo a mesma API do `fitmate-backend` usada pelo PWA em `fitmate-frontend`.

## Rodando localmente (Windows via WSL2)

```bash
pnpm install
npx expo login   # uma vez só, cria/usa uma conta Expo (grátis)
pnpm start --tunnel
```

**No WSL2, sempre use `--tunnel`.** O modo padrão (LAN) anuncia o IP interno do WSL, não o IP da rede Wi-Fi — o Expo Go no celular não consegue alcançar esse endereço, mesmo com o celular na mesma rede do PC. O túnel contorna isso expondo o Metro bundler numa URL pública temporária.

**`--tunnel` sozinho exige estar logado numa conta Expo** (`npx expo login`, grátis) — ele usa o relay oficial da Expo, não ngrok. Sem login, dá `CommandError: Couldn't create a signed tunnel URL...`. Se não quiser criar conta, use `pnpm start --tunnel ngrok` em vez disso (usa o `@expo/ngrok` já instalado como devDependency) — funciona sem login, mas o túnel grátis do ngrok é menos estável e pode cair em sessões mais longas.

Depois de rodar, aponte a câmera do iPhone pro QR code que aparece no terminal (ou abra o link direto no Expo Go). **A tecla `s` no terminal do Expo CLI alterna entre abrir no Expo Go ou num dev build — ela não ativa o túnel**; o túnel só liga com a flag `--tunnel` (ou apertando `shift+t`... na prática, mais simples sempre passar `--tunnel` já no comando).

A URL da API vem de `EXPO_PUBLIC_API_URL` (`.env`/`.env.example`) — por padrão aponta pra produção (`https://api.scramblee.app`).

## Android: contador de passos precisa de um build de desenvolvimento

O Expo Go **não** serve pra testar o contador de passos no Android — ele usa
um módulo nativo local (`modules/steps-history/`, veja mais abaixo) que só
existe num build de verdade. No iPhone/Expo Go isso não é um problema (a
leitura de passos lá usa só o `expo-sensors`, sem módulo nativo nenhum).

```bash
npx eas login          # uma vez só, mesma conta Expo do login acima
npx eas build:configure  # só na primeira vez, se ainda não tiver um projectId em app.json
npx eas build --profile development --platform android
```

Isso gera um `.apk` (perfil `development` em `eas.json`) — baixe e instale
no aparelho ou emulador Android (precisa ser uma imagem **com Google Play**
completo, não só "Google APIs", senão a Recording API usada pro histórico
de passos não funciona). Depois de instalado, roda `pnpm start` normalmente
e abre pelo app instalado (não pelo Expo Go) — ele já vem com o cliente de
desenvolvimento (`expo-dev-client`) pra conectar no Metro.

Só precisa gerar um `.apk` novo quando o código **nativo** mudar (ex.:
editar algo em `modules/steps-history/android/`) — mudança de JS/TS
continua com Fast Refresh normal, sem precisar rebuildar.

## Estrutura

- `src/app/` — rotas (Expo Router), grupos `(auth)` e `(app)`.
- `src/api/` — chamadas HTTP pra API.
- `src/auth/` — guarda de sessão (tokens em `expo-secure-store`).
- `src/components/` — UI (primitivos em `ui/`, telas por domínio em subpastas).
- `src/theme/` — tokens de design (cores, tipografia, espaçamento), espelhando `design-system.md` do monorepo.
- `src/i18n/` — dicionários PT/EN e o helper `t()`.
- `src/lib/` — funções puras portadas do `fitmate-frontend` (datas, formatação, etc).
- `src/steps/` — contador de passos automático (`StepsProvider`/`useSteps()`, wrapper `pedometer.ts`).
- `modules/steps-history/` — módulo nativo local (Android-only) usado só pelo `pedometer.ts`, pra ler histórico de passos via Play Services (ver seção acima).
