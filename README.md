# Florescer 🌱

Um aplicativo mobile para controle e acompanhamento de hábitos — agora com **Boss Fight Cooperativo (Raid Semanal)** e **Biblioteca de Templates Pré-Prontos**, desenvolvido com React Native e Expo.

## 📸 Capturas de Tela

| Hoje | Raid Cooperativa | Biblioteca de Templates | Insights |
| :---: | :---: | :---: | :---: |
| ![Tela Hoje](docs/screenshots/hoje.png) | ![Tela Raid Cooperativa](docs/screenshots/raid.png) | ![Tela Biblioteca de Templates](docs/screenshots/templates.png) | ![Tela Insights](docs/screenshots/insights.png) |

## 📱 Funcionalidades

- ✅ **Gerenciamento de Hábitos por Dia da Semana**: Crie, edite, pause (modo férias), filtre por categoria e reorganize hábitos com arrastar e soltar, separando hábitos de **Hoje** de **Outros dias & Pausados**
- ⚔️ **Boss Fight Cooperativo (Raid Semanal)**: Crie ou entre em salas com amigos via código de convite para enfrentar chefões semanais em arte halftone (`Espectro da Procrastinação`, `Golem da Inércia`, `Hidra da Distração` e `Titã do Eclipse`), causar dano com multiplicador de ofensiva, fraqueza e golpe crítico, sofrer contra-ataques em grupo por metas pendentes e desbloquear loot cosmético (auras, títulos e emblemas)
- 📚 **Biblioteca de Templates Pré-Prontos**: Escolha entre **17 templates individuais** e **5 pacotes prontos** (*Manhã Solar*, *Modo Foco & Estudos*, *Corpo em Movimento*, *Noite Serena* e *Esquadrão Anti-Boss*) com busca em tempo real, filtro por categoria, adição em 1 toque sem duplicatas ou personalização completa antes de salvar
- 🌸 **Florescer Visual (Pétalas em Halftone)**: Cada hábito concluído acende uma pétala em uma flor geométrica interativa (`HalftoneBloom`), com botão **Desfazer** rápido em toast e feedback de dano no chefão ativo
- 🔥 **Sistema de Ofensivas (Streaks)**: Contadores dinâmicos, recorde pessoal, proteção em modo férias e reversão limpa ao desmarcar no mesmo dia
- 🔄 **Ciclo de Reset Diário Inteligente**: Zera automaticamente o progresso a cada novo dia mantendo suas ofensivas intactas
- ⏱️ **Timer de Foco com Anel Pontilhado**: Cronômetro com anel circular de progresso pontilhado, aura solar, presets (5, 10, 15 e 25 min), controles `-10s/+10s` e som zen ao finalizar
- ✍️ **Diário de Reflexões**: Registre anotações diárias vinculadas a cada hábito
- 📊 **Insights & Índice de Constância**: Pontuação de constância (de 0 a 10), dimensões expansíveis com medidores de 10 pontos (`TenDotMeter`), heatmap de 28 dias e medalhas de conquistas
- 🌱 **Onboarding Interativo**: Escolha hábitos iniciais em chips que abrem pétalas em tempo real antes de começar
- ⏰ **Lembretes Diários & Feedback Háptico**: Notificações locais agendadas e vibrações sutis ao interagir e concluir metas
- 🔐 **Proteção Biométrica & Backup JSON**: Desbloqueio com Face ID / digital (`expo-local-authentication`) e exportação/restauração local
- ☁️ **Sincronização em Nuvem (MongoDB Atlas)**: Arquitetura offline-first com merge seguro por `updatedAt`, autenticação opcional por Bearer Token, CORS configurável e rate limit
- ⚙️ **Temas Claro & Escuro (Solar Bloom)**: Paleta editorial alabastro, branco, preto obsidiana e brilho solar terracota (`#E85D22`)

## 🛠️ Tecnologias Utilizadas

- **React Native 0.88 & Expo SDK 58** - Framework mobile multiplataforma (iOS, Android e Web)
- **React 19 & TypeScript** - Tipagem estática e componentes modernos
- **Expo Router** - Roteamento declarativo baseado em arquivos
- **Zustand & AsyncStorage** - Gerenciamento de estado e persistência local offline-first
- **Node.js, Express 5 & MongoDB Atlas** - API REST com autenticação Bearer opcional, CORS configurável, rate limiting e merge por `updatedAt`
- **React Native SVG & @expo-google-fonts/inter** - Ilustrações orgânicas em halftone (`HalftoneBloom`, `DottedProgressRing`, `HalftoneBoss`) e tipografia geométrica `Inter`
- **Expo Notifications, Haptics & Local Authentication** - Lembretes agendados, feedback tátil e bloqueio biométrico
- **React Native Draggable FlatList, Reanimated & Gesture Handler** - Reorganização fluida de hábitos e micro-interações
- **Jest & jest-expo** - Testes unitários automatizados para streaks, modo férias, sincronização, motor de combate da Raid e biblioteca de templates

## 📋 Pré-requisitos

- Node.js (versão 18 ou superior)
- npm ou yarn
- Expo CLI

## 🚀 Como executar o projeto

1. **Clone o repositório**

   ```bash
   git clone https://github.com/seu-usuario/florescer.git
   cd florescer
   ```

2. **Instale as dependências**

   ```bash
   cd florescer
   npm install
   ```

3. **Configure as Variáveis de Ambiente**

   Copie o arquivo de exemplo e preencha os valores desejados (`MONGODB_URI`, `CORS_ORIGIN`, `API_SECRET_TOKEN`, `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_API_TOKEN`):

   ```bash
   cp .env.example .env
   ```

   *(Nota: O arquivo `.env` já está no `.gitignore` e nunca será enviado para o GitHub).*

4. **Inicie o servidor de sincronização em nuvem e Raids (opcional)**

   ```bash
   npm run server
   ```

5. **Execute o aplicativo**

   ```bash
   npx expo start -c
   ```

6. **Execute os testes unitários**

   ```bash
   npx jest --watchAll=false
   ```

7. **Abra no dispositivo**

   - Pressione `w` para abrir na Web
   - Pressione `a` para abrir no emulador Android
   - Pressione `i` para abrir no simulador iOS
   - Ou use o Expo Go no seu celular para escanear o QR Code

## 📦 Gerar APK & GitHub Releases

O projeto já está configurado para compilar o `.apk` automaticamente no GitHub Actions e publicá-lo em **Releases** (sem precisar instalar o Android SDK localmente):

- **Automático a cada push na `main`:** compila o `.apk` e publica uma nova release com a tag `v<versão>-build.<número>`.
- **Via Tag Git (Versão Estável):**

  ```bash
  git tag v1.0.0
  git push origin v1.0.0
  ```

- **Manualmente no GitHub:** acesse **Actions → Build & Release Android APK → Run workflow**.
- **Via EAS Build (opcional):**

  ```bash
  cd florescer
  npm run build:apk
  ```

## 🎨 Design System — Solar Bloom

O aplicativo utiliza um design system minimalista e orgânico inspirado em aplicativos de mindfulness:

- **Paleta**: Fundo alabastro fosco (`#F2F2F2`), cartões brancos flutuantes (`#FFFFFF`), elementos ativos em preto obsidiana (`#090807`) e destaque solar terracota/âmbar (`#E85D22` / `#FFB067`), com modo escuro harmonizado
- **Inversão Branco ↔ Obsidiana**: Cartões de hábitos, dimensões e filtros invertem de branco para preto obsidiana ao serem selecionados/expandidos
- **Arte Halftone em SVG**: Componentes `HalftoneBloom`, `DottedProgressRing`, `TenDotMeter` e `MicroPetalBadge` em `components/BloomArtwork.tsx`, além dos chefões semanais e auras cosméticas em `components/BossArtwork.tsx`
- **Tipografia**: Família geométrica `Inter` com números tabulares para métricas, barras de HP e cronômetros
- **Navegação**: Dock flutuante em cápsula obsidiana na parte inferior (`Hoje`, `Raid`, `Insights`, `Perfil`) com indicador ativo branco e ponto solar laranja

## 👨‍💻 Autor

Desenvolvido com ❤️ por Rafael Merlo

---

**Florescer** - Transforme pequenos hábitos em grandes conquistas! 🌱✨
