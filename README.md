<p align="center">
  <a href="https://aiwrapped.8yz.eu">
    <img src="./.github/readme/logo.png" width="80" height="80" alt="Logo AI Wrapped" />
  </a>
</p>

<h1 align="center">AI Wrapped</h1>

<p align="center">Ton Wrapped Spotify, mais pour tes agents IA.</p>

<p align="center">
  <a href="https://aiwrapped.8yz.eu"><strong>Générer mon Wrapped</strong></a> ·
  <a href="https://aiwrapped.8yz.eu/collect.py">Lire le script</a> ·
  <a href="./CHANGELOG.md">Changelog</a> ·
  <a href="https://github.com/00j5y/aiwrapped/releases">Releases</a>
</p>

<p align="center">
  <a href="https://aiwrapped.8yz.eu">
    <img src="./.github/readme/hero.webp" width="100%" alt="Landing d'AI Wrapped avec l'aperçu des stories dans une fenêtre d'app" />
  </a>
</p>

AI Wrapped lit les compteurs de tokens laissés par tes agents IA sur ta machine et en fait 6 stories à partager : total, coût au prix API, mois par mois, modèles préférés, équipe d'agents et ton genre de l'année.

Le site est en français et en anglais, selon la langue de ton navigateur.

Il marche avec Claude Code, Codex, Gemini CLI, Antigravity, Qwen Code, OpenCode, Hermes, Cline, Roo Code et Kilo Code, sous macOS, Linux et Windows. Si un de ces agents a tourné sur ton ordi, AI Wrapped sait le compter.

<p align="center">
  <img src="./.github/readme/stories.webp" width="100%" alt="Les 6 stories générées avec des données de démo" />
</p>

## Ce que tu obtiens

- **Une story animée.** Ton année se rejoue en plein écran, carte par carte : chiffres qui défilent, barres qui poussent, et chaque carte s'ouvre depuis la vignette de la précédente. Tape pour avancer, maintiens pour mettre en pause.
- **6 stories prêtes à poster.** Format 1080x1920, exportées en PNG en un clic depuis le navigateur.
- **Un Wrapped vraiment à toi.** 10 genres (Night Shipper, Marathonien, Cache Wizard…) et des dizaines de comparaisons choisies selon tes chiffres : Wikipédia, kebabs, loyers, romans, journées de 8 h.
- **Tous les modèles.** Anthropic, OpenAI, Google, Mistral, DeepSeek, Qwen, Moonshot, xAI, Zhipu, MiniMax, Meta, Cohere, Perplexity, Amazon. Le coût est estimé au prix API public de 435 modèles.
- **100 % local.** Le script ne lit que les champs `usage` et les horodatages. Jamais tes prompts, ton code ni tes clés.
- **Zéro serveur, zéro IA.** Les stats et les phrases sont calculées dans ton navigateur à partir de modèles écrits à l'avance. Aucun appel d'API, rien n'est envoyé.

## Utilisation

### 1. Collecter

Sous macOS ou Linux :

```bash
curl -fsSL https://aiwrapped.8yz.eu/collect.py | python3 -
```

Sous Windows, dans PowerShell :

```powershell
irm https://aiwrapped.8yz.eu/collect.py -OutFile collect.py; python collect.py
```

Python 3.9+ suffit, sans dépendance. Si `python` ouvre le Microsoft Store, lance `py collect.py`. Le script écrit `ai-wrapped.json` dans le dossier courant.

Pas envie d'ouvrir un terminal ? Le site donne un prompt à coller dans ton agent : il lit le script, le lance et te donne le chemin du fichier.

### 2. Déposer

Glisse `ai-wrapped.json` sur [aiwrapped.8yz.eu](https://aiwrapped.8yz.eu). Le fichier ne quitte pas ton navigateur.

### 3. Partager

Regarde la story, puis télécharge les 6 PNG et poste-les où tu veux.

## Agents détectés

| Agent                       | Où sont lus les compteurs                                         |
| --------------------------- | ----------------------------------------------------------------- |
| Claude Code (+ sous-agents) | `~/.claude/projects`, et `~/.claude/stats-cache.json` au-delà de 30 jours |
| Codex (+ sous-agents, review) | `~/.codex/sessions` (`.jsonl` et `.jsonl.zst`)                  |
| Gemini CLI                  | `~/.gemini/tmp/*/chats`                                           |
| Antigravity (app, IDE, CLI) | `~/.gemini/antigravity*/conversations` (`.db`)                    |
| Qwen Code                   | `~/.qwen/tmp/*/chats`                                             |
| OpenCode                    | `~/.local/share/opencode`                                         |
| Hermes                      | `~/.hermes/state.db`                                              |
| Cline, Roo Code, Kilo Code  | `globalStorage` de VS Code, Cursor, Windsurf, VSCodium            |

Claude Code efface ses conversations après 30 jours (réglage `cleanupPeriodDays`). Pour ces jours-là, le collecteur reprend les totaux du cache de `/stats` : ils sont estimés, et le fichier produit le signale par `estimated_until`.

Sous Windows, `~` correspond à `%USERPROFILE%` et les extensions VS Code sont lues dans `%APPDATA%`. `CLAUDE_CONFIG_DIR`, `CODEX_HOME`, `HERMES_HOME` et les variables `XDG_*` sont respectées.

ChatGPT, claude.ai et le chat de Cursor ne gardent pas de compteur de tokens en local : ils ne peuvent pas être comptés. Pour Antigravity, seules les conversations récentes (`.db`) sont lisibles : les plus anciennes (`.pb`) sont chiffrées.

## « Attends, c'est quoi l'arnaque ? »

Il n'y en a pas. Pas de compte, pas de pub, pas de tracking, pas d'abonnement. Le site est un build statique servi par nginx : il n'a même pas de backend pour recevoir tes données.

Le script est court et lisible : [lis-le](./web/public/collect.py) avant de le lancer, c'est fait pour.

## Développer

```bash
cd web && npm install && npm run dev
```

Le serveur de dev écoute sur [localhost:5174](http://localhost:5174). Stack : React 19, TypeScript, Tailwind CSS 4 et Vite, export PNG avec `html-to-image`.

Le collecteur a un test de bout en bout, lancé par la CI sous Linux, macOS et Windows :

```bash
python3 -m unittest discover tests
```

## Déployer

```bash
docker compose up -d --build
```

Build multi-stage (Node puis nginx), le site écoute sur le port 8080.

## Structure

- [`web/public/collect.py`](./web/public/collect.py) : collecteur local
- [`web/src/lib/stats.ts`](./web/src/lib/stats.ts) : calcul des stats à partir du JSON
- [`web/src/lib/persona.ts`](./web/src/lib/persona.ts) : genres, comparaisons et punchlines
- [`web/src/lib/prices.ts`](./web/src/lib/prices.ts) : grille de prix API pour l'estimation du coût
- [`web/src/cards/Cards.tsx`](./web/src/cards/Cards.tsx) : les 6 stories
- [`web/src/components/Story.tsx`](./web/src/components/Story.tsx) : le lecteur animé (timeline par carte, transition « portail »)
- [`web/src/components/`](./web/src/components) : landing et génération

## Licence

[MIT](./LICENSE) : tu peux réutiliser, modifier et redistribuer le code, y compris commercialement, en gardant la mention de licence.

## Mentions

Projet indépendant, non affilié à Anthropic, OpenAI, Google ni Spotify. Les noms de modèles et d'agents appartiennent à leurs éditeurs.
