# TokenFlex : Token Wrapped

Le récap annuel de tes agents IA, façon Wrapped : 6 stories 1080x1920 générées à partir de tes vrais logs.

## Comment ça marche

1. `collect.py` lit les logs des agents installés sur ta machine et écrit `token-wrapped.json`.
   Le fichier ne contient que des compteurs (tokens par modèle, par jour, par heure) : aucun prompt, aucun code.
2. Tu déposes ce fichier sur le site. Les stats et les images sont calculées dans le navigateur.
3. Tu télécharges les 6 cartes en PNG.

```bash
curl -fsSL https://<ton-domaine>/collect.py | python3 -
```

## Providers détectés

| Agent | Source |
|-------|--------|
| Claude Code (+ sous-agents) | `~/.claude/projects` |
| Codex (+ sous-agents, review) | `~/.codex/sessions` (`.jsonl` et `.jsonl.zst`) |
| Gemini CLI | `~/.gemini/tmp/*/chats` |
| OpenCode | `~/.local/share/opencode` |
| Hermes | `~/.hermes/state.db` |
| Cline, Roo Code, Kilo Code | `globalStorage` de VS Code, Cursor, Windsurf |

ChatGPT, claude.ai et Cursor (chat) ne gardent pas de compteurs de tokens en local.

## Lancer le site

```bash
docker compose up -d --build
```

Le site écoute sur le port 8080. Aucun backend, aucune base de données : nginx sert des fichiers statiques.

## Structure

- `site/collect.py` : collecteur local (Python 3.8+, sans dépendance)
- `site/stats.js` : calcul des stats à partir du JSON
- `site/persona.js` : genres, comparaisons et punchlines personnalisés
- `site/cards.js` : rendu des 6 cartes
- `site/prices.js` : grille de prix API (models.dev) pour l'estimation du coût
