# Changelog

## 3.2.0 (2026-12-03)

### Fonctionnalités

- **story** : lecteur plein écran qui rejoue les cartes comme une story (inspiré de git-wrapped.com) : entrées animées carte par carte, chiffres qui défilent, barre de progression, pause en maintenant, tap, swipe et clavier
- **story** : transition « portail » : la vignette de la carte suivante grandit jusqu'à couvrir l'écran, et l'écran se rétracte dans la précédente au retour

### Corrections

- **generate** : le bloc « Copier le prompt » ne déborde plus sur mobile

## 3.1.0 (2026-12-03)

### Fonctionnalités

- **collector** : compte les tokens d'Antigravity (app, IDE et CLI), conversations récentes uniquement (les anciennes sont chiffrées)

### Corrections

- **stats** : prix trouvé pour les modèles sans suffixe `-preview` ou `-latest` (Gemini 3 Flash, Gemini 3.1 Pro…)

## 3.0.0 (2026-12-03)

### Changements majeurs

- **brand** : le projet s'appelle désormais **AI Wrapped** : « ton Wrapped Spotify, mais pour tes agents IA »
- **site** : nouvelle adresse `aiwrapped.8yz.eu`, l'ancienne redirige en 301
- **collector** : le fichier produit s'appelle `ai-wrapped.json` (les anciens `token-wrapped.json` restent acceptés)

### Documentation

- README, image de partage et aperçus des stories mis à jour

## 2.4.0 (2026-12-03)

### Fonctionnalités

- **seo** : une URL par langue (`?lang=fr`, `?lang=en`) avec `hreflang` et canonique
- **seo** : balises Open Graph et X avec une image de partage, données structurées JSON-LD
- **seo** : `robots.txt` et `sitemap.xml`

## 2.3.0 (2026-12-03)

### Fonctionnalités

- **site** : version anglaise, choisie selon la langue du navigateur, avec un bouton FR / EN dans la nav
- **cards** : stories et punchlines en anglais, nombres, dates et heures au format de la langue
- **collector** : messages du terminal en anglais si la locale système n'est pas française

### Corrections

- **cards** : « 1,7 millionsd » affiché au-delà d'un milliard de tokens écrits

### Documentation

- licence MIT

## 2.2.0 (2026-12-03)

### Fonctionnalités

- **cards** : stories refaites façon Wrapped coloré : dégradés liquides générés en SVG avec du grain, une couleur d'accent par carte, palette propre à chaque fichier
- **cards** : titres et chiffres en Archivo Expanded, carte résumé avec une pochette 2026 générée

### Documentation

- aperçus du README régénérés avec les nouvelles stories

## 2.1.0 (2026-12-03)

### Fonctionnalités

- **site** : commande PowerShell pour Windows, OS détecté automatiquement

### Corrections

- **collector** : fonctionne sous Windows (bases SQLite, chemins avec espaces ou accents, console sans UTF-8, `.zst` via `zstandard`)
- **collector** : respecte `XDG_CONFIG_HOME` sous Linux

### Tests

- **collector** : test de bout en bout lancé par la CI sous Linux, macOS et Windows (Python 3.9 à 3.13)

### Documentation

- README refait, avec visuels et installation par OS

## 2.0.0 (2026-12-03)

### Fonctionnalités

- **site** : front réécrit en React, TypeScript et Tailwind CSS, nouvelle DA inspirée de linear.app
- **brand** : le projet s'appelle Token Wrapped, nouveau logo « Barres W »
- **cards** : nouvelles stories sombres à halo pastel, genre de l'année avec chiffres clés
- **collector** : ajoute Qwen Code
- **stats** : reconnaît Mistral, DeepSeek, Qwen, Moonshot, xAI, Zhipu, MiniMax, Meta, Cohere, Perplexity et Amazon (435 modèles tarifés)
- **site** : bouton pour essayer avec des données de démo

### Build

- **docker** : build multi-stage Node puis nginx, cache long sur les assets

### BREAKING CHANGES

- le dossier `site/` est remplacé par `web/` et `collect.py` est servi depuis `web/public/`

## 1.1.0 (2026-12-03)

### Fonctionnalités

- **site** : prompt à coller dans son agent pour lancer le collecteur sans terminal

### Corrections

- **site** : la zone de dépôt s'affiche correctement

## 1.0.0 (2026-12-03)

### Fonctionnalités

- **collector** : collecteur local multi-providers (Claude Code, Codex, Hermes, Gemini CLI, OpenCode, Cline, Roo Code, Kilo Code)
- **stats** : totaux, cache, coût au prix API, top modèles, équipe d'agents, mois, heures, records
- **cards** : 6 stories 1080x1920 exportables en PNG
- **site** : landing façon Evervault, génération 100 % côté navigateur
- **persona** : genres, comparaisons et punchlines personnalisés

### Build

- **docker** : conteneur nginx statique, compose sur le port 8080
