# Token Wrapped

Le récap annuel de tes agents IA, façon Wrapped : 6 stories 1080x1920 générées à partir de tes vrais logs.
Gratuit, sans compte, sans IA : tout est calculé dans ton navigateur.

Site : https://tokenwrapped.8yz.eu

## Comment ça marche

1. `collect.py` lit les logs des agents installés sur ta machine et écrit `token-wrapped.json`.
   Le fichier ne contient que des compteurs (tokens par modèle, par jour, par heure) : aucun prompt, aucun code.
2. Tu déposes ce fichier sur le site. Les stats, le genre et les comparaisons sont calculés dans le navigateur
   à partir de modèles de phrases écrits à l'avance (aucun appel d'API).
3. Tu télécharges les 6 cartes en PNG.

```bash
curl -fsSL https://tokenwrapped.8yz.eu/collect.py | python3 -
```

## Agents détectés

| Agent | Source |
|-------|--------|
| Claude Code (+ sous-agents) | `~/.claude/projects` |
| Codex (+ sous-agents, review) | `~/.codex/sessions` (`.jsonl` et `.jsonl.zst`) |
| Gemini CLI | `~/.gemini/tmp/*/chats` |
| Qwen Code | `~/.qwen/tmp/*/chats` |
| OpenCode | `~/.local/share/opencode` |
| Hermes | `~/.hermes/state.db` |
| Cline, Roo Code, Kilo Code | `globalStorage` de VS Code, Cursor, Windsurf |

Éditeurs de modèles reconnus : Anthropic, OpenAI, Google, Mistral, DeepSeek, Qwen, Moonshot, xAI, Zhipu,
MiniMax, Meta, Cohere, Perplexity, Amazon. Le coût est estimé au prix API public (435 modèles, source models.dev).

ChatGPT, claude.ai et Cursor (chat) ne gardent pas de compteurs de tokens en local.

## Stack

React 19, TypeScript, Tailwind CSS 4, Vite. Export PNG avec `html-to-image`. Aucun backend : nginx sert le build statique.

## Développer

```bash
cd web && npm install && npm run dev
```

## Déployer

```bash
docker compose up -d --build
```

Build multi-stage (Node puis nginx). Le site écoute sur le port 8080.

## Structure

- `web/public/collect.py` : collecteur local (Python 3.8+, sans dépendance)
- `web/src/lib/stats.ts` : calcul des stats à partir du JSON
- `web/src/lib/persona.ts` : genres, comparaisons et punchlines personnalisés
- `web/src/lib/prices.ts` : grille de prix API pour l'estimation du coût
- `web/src/cards/Cards.tsx` : les 6 stories
- `web/src/components/` : landing (DA inspirée de linear.app) et génération
