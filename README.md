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

## Estrutura

- `src/app/` — rotas (Expo Router), grupos `(auth)` e `(app)`.
- `src/api/` — chamadas HTTP pra API.
- `src/auth/` — guarda de sessão (tokens em `expo-secure-store`).
- `src/components/` — UI (primitivos em `ui/`, telas por domínio em subpastas).
- `src/theme/` — tokens de design (cores, tipografia, espaçamento), espelhando `design-system.md` do monorepo.
- `src/i18n/` — dicionários PT/EN e o helper `t()`.
- `src/lib/` — funções puras portadas do `fitmate-frontend` (datas, formatação, etc).
