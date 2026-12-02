<div align="center">

<img src="docs/media/hero.svg" alt="Pokédex v2.0 — 3D Pokédex unit, animated sprites across 9 generations, 3 themes (Neon, Silph Daylight, Ultra-Retro), bio-scanner quiz, and 6v6 ghost battle arena" width="100%">

<p>
  <a href="https://pixel-dex-psi.vercel.app"><img alt="Live" src="https://img.shields.io/badge/live-boot%20the%20dex-ff4d6d?style=for-the-badge&labelColor=1d2a6b"></a>
  <img alt="Data" src="https://img.shields.io/badge/data-Pok%C3%A9API%20%C2%B7%201%2C025%20Species-5cf2ff?style=for-the-badge&labelColor=1d2a6b">
  <img alt="3D" src="https://img.shields.io/badge/3D-Three.js%20%C2%B7%20Sketchfab-ffe14d?style=for-the-badge&labelColor=1d2a6b">
  <img alt="Firestore" src="https://img.shields.io/badge/Firestore-Charts%20%26%20Daily-ff4d6d?style=for-the-badge&labelColor=1d2a6b">
  <img alt="License" src="https://img.shields.io/badge/license-MIT-5cf2ff?style=for-the-badge&labelColor=1d2a6b">
</p>

<p><em>Pixel art meets cyber-lab cinema, with an interactive 3D Pokédex: 1,025 Pokémon across 9 generations,<br>
Neon / Silph Daylight (Light) / Ultra-Retro themes, cry oscilloscope, Daily Pokédle and 6v6 Ghost Arena.</em></p>

<img src="docs/screenshots/landing.png" alt="The Pokédex landing page" width="100%">

</div>

<img src="docs/media/divider.svg" width="100%" alt="">

## The idea

Built as a retro-futuristic hardware Pokédex, the experience boots into a 12-column command deck featuring a real-time Three.js 3D Pokédex unit (`HD` & `Voxel` `.glb` models with a live 2D hologram screen and Sketchfab 3D mode), quick generation cartridges, 18 pixel type chips, and adaptive themes. Underneath it stays fast and practical: lazy-loaded code-split routes, instant `/` search across all 1,025 Pokémon, deep detail laboratories, and shareable team/duel URLs.

> **Honest Firestore leaderboards without a custom backend.** Every entry view increments `views/{pokemonId}` strictly by `+1` (`count == 1` on create, `count == resource.data.count + 1` on update), signed-in trainers sync up to 6 valid IDs in `users/{uid}`, and `dailyScores/{date}_{uid}` locks submissions to `request.auth.uid` with bounded attempts and scores.

<img src="docs/media/divider.svg" width="100%" alt="">

## Features

| | |
|---|---|
| **Interactive 3D Pokédex (`/`)** | Three.js hardware viewer switching between HD `.glb`, Pixel `.glb` + holographic sprite display, and an interactive Sketchfab 3D embed inside a compact command deck. |
| **National Dex Command (`/explore`)** | Silph Co. telemetry console with collapsible Featured & Top Viewed drawers, instant `/` keyboard search, 9 generation tabs, 18 `TypePixelIcon` filters, and **Biome Atlas** view across 6 ecosystems. |
| **Ghost Team Arena (`/battle`)** | Turn-based 6v6 replay stadium featuring Kanto/Sinnoh/Mythic rival presets, Random 6, Showdown animated sprites, `AUTO 1X` / `2X` / `INSTANT`, live MVP analytics, and shareable `?vs=` QR duel invites. |
| **Bio-Scanner Quiz & Daily Pokédle (`/quiz`)** | 3 game modes — **Arcade Silhouette**, **Blind Cry Audio** (real Cry Oscilloscope), and global **Daily Pokédle** (8 tries, 7-column clue matrix, emoji grid share & cloud league), plus Type/Spec clue toggles and `1–4` keyboard shortcuts. |
| **Deep Detail Labs (`/pokemon/:id`)** | Real **Cry Oscilloscope** (wave/FFT + speed/retro), **ChronoDex** era sprites, **Scale Arena**, **Wild Encounter Radar**, **Palette Swap Lab**, evolution trees, and **Holo Card Studio** printable PNG trainer cards. |
| **Team Builder & 6th-Man Solver** | 6-slot persistent squad bar with 18-type defensive weakness matrix, STAB offensive coverage checker, and a mathematical synergy recommender for open slots. |
| **3 Hardware Themes & Web Audio** | Cycle cleanly through *Neon*, *Silph Co. Ceramic Daylight (Light)*, and *Ultra-Retro*, with custom SVG/raster lab backdrops, CRT scanline mode, dynamic per-Pokémon type accent colors, 8-bit SFX, and **Adaptive Chiptune Synth**. |
| **TR / EN & Code-Split Speed** | Automatic i18next Turkish/English switcher, PWA support, and `React.lazy` splitting (`Index`, `PokemonModal`, `TeamBuilder`, `Landing`, `BattlePage`, `QuizPage`). |

<table>
  <tr>
    <td width="33%"><img src="docs/screenshots/explore-grid.png" alt="Explore grid"></td>
    <td width="33%"><img src="docs/screenshots/detail.png" alt="Detail view"></td>
    <td width="33%"><img src="docs/screenshots/quiz.png" alt="Quiz"></td>
  </tr>
  <tr>
    <td align="center">Explore</td><td align="center">Detail</td><td align="center">Quiz</td>
  </tr>
</table>

<img src="docs/media/divider.svg" width="100%" alt="">

## How it fits together

```mermaid
flowchart LR
  API[PokéAPI · 1,025 Pokémon · Cries · Sprites] --> UI[React 18 · Vite · React.lazy<br/>/ · /explore · /pokemon/:id · /battle · /quiz]
  MODELS[3D .glb + Custom SVG/Lab Backdrops] --> UI
  UI --> THEME[3 Themes + dynamicTheme<br/>Neon · Silph Daylight Light · Ultra-Retro]
  UI --> SFX[Web Audio · Cry Oscilloscope · Adaptive Synth]
  UI --> ENGINE[battleEngine · dailyChallenge · typeMatchup]
  UI -- views +1 / users / dailyScores --> FS[(Firestore Security Rules)]
  UI <--> LS[(LocalStorage · theme allowlist · team · quiz · daily)]
```

| Route | Page |
|---|---|
| `/` | Compact 3D Pokédex command landing with Three.js `.glb` hardware viewer, generation timeline & type deck |
| `/explore` | National Dex telemetry console, collapsible Spotlight/Charts drawers, search, filters, Biome Atlas & team builder |
| `/pokemon/:id` | Shareable detail modal/page with Cry Oscilloscope, ChronoDex, Scale Arena, Encounter Radar, Palette Swap & Holo Card |
| `/battle` | 6v6 Ghost Team Arena with Red/Cynthia/Titans presets, `?vs=` QR duel invites & turn-by-turn combat telemetry |
| `/quiz` | Bio-Scanner Quiz (Silhouette, Blind Cry Audio with hints & keyboard shortcuts) + global Daily Pokédle league |

<img src="docs/media/divider.svg" width="100%" alt="">

## Türkçe özet

**Pokédex v2.0**, 9 nesil boyunca **1.025 Pokémon**'u tek bir donanım arayüzünde toplayan sinematik ve etkileşimli bir web Pokédex deneyimi. Ana sayfada **Three.js** tabanlı 3D Pokédex ünitesi (`HD` ve `Voxel` `.glb` modelleri + canlı hologram ekranı), Kanto donanım lensli ortak üst bar ve detaylı Pokémon footer yer alıyor.

Son güncellemelerle **Open Dex (`/explore`)** gereksiz dikey uzunluktan arındırılıp Silph Co. Telemetri Komuta Merkezi'ne dönüştürüldü; **Battle (`/battle`)** ve **Quiz & Günlük Pokédle (`/quiz`)** sayfaları ana temaya uyumlu şekilde sıfırdan yenilendi. Ayrıca *Neon* ve *Ultra-Retro* modlarının yanına özel SVG mimari laboratuvar arka planlı **Silph Co. Daylight (Light)** aydınlık tema eklendi. Performans tarafında `React.lazy` kod bölme ile başlangıç paketi küçültüldü; güvenlik tarafında `firestore.rules` (`views`, `users`, `dailyScores`), tema doğrulaması ve DOM güvenliği sıkılaştırıldı. Arayüz tamamen **Türkçe ve İngilizce** destekli.

<img src="docs/media/divider.svg" width="100%" alt="">

## Development

```sh
npm install      # or bun install
npm run dev      # http://localhost:8080
npm run lint
npm test         # vitest (11 unit & integration tests)
npm run build
```

The Firebase web config lives in `src/lib/firebase.ts`; deploy `firestore.rules` and `firestore.indexes.json` with the Firebase CLI.

```
src/pages/              Landing, Index (/explore & /pokemon/:id), BattlePage, QuizPage, NotFound
src/components/         SearchSection, CollectionGrid, BiomeExplorer, PokemonModal, TeamBuilder,
                        DailyPokedle, CryOscilloscope, ChronoDex, ScaleArena, EncounterRadar,
                        PaletteSwapLab, HoloCardStudio, SettingsBar
src/components/landing/ Pokedex3DViewer, GenerationTimeline, TypeShowcase, PokemonFooter, AudioToggle
src/lib/                pokemon (PokéAPI), typeMatchup, battleEngine, dailyChallenge, dynamicTheme,
                        adaptiveSynth, viewTracker, sfx, i18n, firebase
src/hooks/              usePokemon, useAllPokemonNames, useViews
public/                 models/*.glb, images/{pokedex-lab-bg.jpg,silph-daylight-bg.svg,dex-command-banner.svg,biome-atlas-bg.svg}
```

<div align="center">
<br>
<a href="https://github.com/kutluhangil"><img src="docs/media/signature.svg" width="100%" alt="Built by kutluhangil"></a>
<sub>MIT licensed · a non-commercial fan project · Pokémon and all related names are trademarks of Nintendo, Game Freak and The Pokémon Company · data from PokéAPI · the sprite in the banner is a generic invented creature.</sub>
</div>
