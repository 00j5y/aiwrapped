#!/usr/bin/env python3
"""AI Wrapped : collecteur local.

Lit les logs des agents IA installés sur cette machine et écrit ai-wrapped.json :
uniquement des compteurs (tokens par modèle, par jour, par heure). Aucun prompt,
aucun code, aucun chemin de projet ne sort de la machine.

Usage : python3 collect.py [--year 2026] [--out ai-wrapped.json]
        (Windows : python collect.py)
Fonctionne sur macOS, Linux et Windows, Python 3.9+, sans dépendance.
"""
import argparse, glob, json, locale, os, re, sqlite3, subprocess, sys
from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path

HOME = Path.home()


def _lang():
    # langue du système : LANG / LC_* sous Unix, locale Windows (« French_France ») sinon
    for k in ('LC_ALL', 'LC_MESSAGES', 'LANG'):
        if os.environ.get(k):
            return os.environ[k]
    try:
        return locale.getlocale()[0] or ''
    except ValueError:
        return ''


FR = _lang().lower().startswith('fr')


def t(fr, en):
    return fr if FR else en


def short_model(name):
    """claude-opus-4-5-20251101 -> claude-opus-4-5 (date de version retirée)."""
    return re.sub(r'-\d{8}$', '', name) if name else name


class Agg:
    """Accumule les compteurs, avec dédoublonnage par id de réponse."""

    def __init__(self, year):
        self.year = year
        self.seen = set()
        self.models = defaultdict(lambda: [0, 0, 0, 0])  # input, cache_write, cache_read, output
        self.tools = defaultdict(lambda: {'tokens': 0, 'sessions': set()})
        self.days = Counter()
        self.hours = Counter()
        self.responses = 0
        self.estimated_until = ''  # jours jusqu'à cette date estimés depuis le cache de /stats

    def add_day(self, tool, model, day, parts, responses):
        """Ajoute des compteurs connus seulement à la journée (valeurs estimées, arrondies au dump)."""
        total = sum(parts)
        if total <= 0:
            return
        m = self.models[short_model(model) or 'inconnu']
        for i, v in enumerate(parts):
            m[i] += v
        self.tools[tool]['tokens'] += total
        self.days[day] += total
        self.responses += responses

    def add(self, tool, session, model, ts, inp=0, cw=0, cr=0, out=0, key=None, count=1):
        if key:
            if key in self.seen:
                return
            self.seen.add(key)
        if ts is None or ts.year != self.year:
            return
        inp, cw, cr, out = (max(int(v or 0), 0) for v in (inp, cw, cr, out))
        model = short_model(model)
        total = inp + cw + cr + out
        if total == 0:
            return
        m = self.models[model or 'inconnu']
        m[0] += inp; m[1] += cw; m[2] += cr; m[3] += out
        t = self.tools[tool]
        t['tokens'] += total
        t['sessions'].add(session)
        local = ts.astimezone()  # fuseau de la machine
        self.days[local.strftime('%Y-%m-%d')] += total
        self.hours[local.hour] += count
        self.responses += count

    def dump(self):
        r = round
        out = {
            'version': 1,
            'year': self.year,
            'generated': datetime.now(timezone.utc).isoformat(timespec='seconds'),
            'responses': r(self.responses),
            'tools': {k: {'tokens': r(v['tokens']), 'sessions': len(v['sessions'])}
                      for k, v in self.tools.items()},
            'models': {k: dict(zip(('input', 'cache_write', 'cache_read', 'output'), map(r, v)))
                       for k, v in self.models.items()},
            'days': {k: r(v) for k, v in sorted(self.days.items())},
            'hours': {str(h): r(n) for h, n in sorted(self.hours.items())},
        }
        if self.estimated_until:
            out['estimated_until'] = self.estimated_until
        return out


def parse_ts(v):
    if v is None:
        return None
    try:
        if isinstance(v, (int, float)):
            return datetime.fromtimestamp(v / 1000 if v > 1e11 else v, timezone.utc)
        return datetime.fromisoformat(str(v).replace('Z', '+00:00'))
    except (ValueError, OSError):
        return None


def open_ro(db_path):
    """Ouvre une base SQLite en lecture seule (URI valide aussi pour C:\\... et les espaces)."""
    return sqlite3.connect(db_path.resolve().as_uri() + '?mode=ro', uri=True)


def read_lines(path):
    """Lit un .jsonl, ou un .jsonl.zst (zstd de Python 3.14, sinon binaire zstd)."""
    if path.endswith('.zst'):
        try:
            from compression import zstd  # Python 3.14+
            with zstd.open(path, 'rb') as f:
                return f.read().splitlines()
        except ImportError:
            pass
        try:
            import zstandard  # module pip, courant sous Windows où le binaire zstd est rare
            with open(path, 'rb') as f:
                return zstandard.ZstdDecompressor().stream_reader(f).read().splitlines()
        except ImportError:
            pass
        try:
            return subprocess.run(['zstd', '-dc', path], capture_output=True, check=True).stdout.splitlines()
        except (OSError, subprocess.CalledProcessError):
            return []
    with open(path, 'rb') as f:
        return f.read().splitlines()


# ---------- Claude Code ----------
# Claude Code efface les transcripts après cleanupPeriodDays (30 jours par défaut). Pour les jours
# effacés, on lit le cache de /stats (stats-cache.json), qui garde des totaux depuis le début.
def claude_code(agg):
    bases = [HOME / '.claude', HOME / '.config' / 'claude']
    if os.environ.get('CLAUDE_CONFIG_DIR'):
        bases.append(Path(os.environ['CLAUDE_CONFIG_DIR']))
    n, done = 0, set()
    for base in bases:
        if not base.is_dir() or base.resolve() in done:
            continue
        done.add(base.resolve())
        stats = claude_stats(base)
        stats_end = stats['end'] if stats else ''
        raw, kept, responses, seen = Counter(), Counter(), Counter(), set()
        for path in glob.glob(str(base / 'projects' / '**' / '*.jsonl'), recursive=True):
            n += 1
            sub = '/subagents/' in path.replace('\\', '/')
            tool = 'Sous-agents Claude' if sub else 'Claude Code'
            for line in read_lines(path):
                if b'"usage"' not in line:
                    continue
                try:
                    d = json.loads(line)
                except ValueError:
                    continue
                m = d.get('message')
                if not isinstance(m, dict) or not isinstance(m.get('usage'), dict) or m.get('model') == '<synthetic>':
                    continue
                u = m['usage']
                ts = parse_ts(d.get('timestamp'))
                day = ts.astimezone().strftime('%Y-%m-%d') if ts else ''
                key = 'c:%s|%s' % (m.get('id'), d.get('requestId'))
                # mesure du doublonnage : une réponse en plusieurs blocs donne plusieurs lignes au même usage
                total = sum(max(int(u.get(k) or 0), 0) for k in
                            ('input_tokens', 'cache_creation_input_tokens', 'cache_read_input_tokens', 'output_tokens'))
                raw[m.get('model')] += total
                if key not in seen:
                    seen.add(key)
                    kept[m.get('model')] += total
                    responses[day] += 1
                if day and day <= stats_end:
                    continue  # jour pris dans le cache de stats
                agg.add(tool, path if sub else d.get('sessionId'), m.get('model'), ts,
                        u.get('input_tokens'), u.get('cache_creation_input_tokens'),
                        u.get('cache_read_input_tokens'), u.get('output_tokens'), key=key)
        if stats:
            claude_stats_fill(agg, stats, raw, kept, responses)
    return n


def claude_stats(base):
    """Lit stats-cache.json et fixe 'end' : dernier jour à prendre dans le cache plutôt que dans les transcripts."""
    try:
        s = json.load(open(base / 'stats-cache.json', encoding='utf-8'))
    except (OSError, ValueError):
        return None
    if not isinstance(s, dict):
        return None
    keep = 30
    try:
        keep = int(json.load(open(base / 'settings.json', encoding='utf-8')).get('cleanupPeriodDays', 30))
    except (OSError, ValueError, TypeError, AttributeError):
        pass
    # le plus ancien jour encore dans les transcripts peut être partiel : on le prend aussi dans le cache
    oldest_partial = (datetime.now() - timedelta(days=keep)).strftime('%Y-%m-%d')
    s['end'] = min(str(s.get('lastComputedDate') or ''), oldest_partial)
    return s


def model_version(name):
    """claude-opus-4-5-20251101 -> (4, 5) : sert à ordonner les modèles dans le temps."""
    nums = [int(x) for x in re.findall(r'-(\d{1,2})(?=-|$)', name or '')]
    return tuple(nums) or (0,)


def claude_stats_fill(agg, s, raw, kept, responses):
    end, year = s['end'], str(agg.year)
    # le cache additionne chaque ligne des transcripts, sans dédoublonner : on applique le ratio mesuré
    ratio = sum(kept.values()) / sum(raw.values()) if sum(raw.values()) else 0.5
    factor = lambda m: kept[m] / raw[m] if raw.get(m) else ratio
    usage = {m: u for m, u in (s.get('modelUsage') or {}).items() if isinstance(u, dict)}
    fields = ('inputTokens', 'cacheCreationInputTokens', 'cacheReadInputTokens', 'outputTokens')
    activity = {a['date']: a for a in s.get('dailyActivity') or [] if isinstance(a, dict) and a.get('date')}
    msgs = lambda d: (activity.get(d) or {}).get('messageCount') or 0

    # réponses par message du cache, mesuré sur les jours présents dans les deux sources
    common = [d for d in activity if end < d <= str(s.get('lastComputedDate')) and responses.get(d)]
    per_msg = sum(responses[d] for d in common) / sum(msgs(d) for d in common) if common else 0.3

    tokens = defaultdict(dict)  # jour -> modèle -> tokens bruts du cache
    for e in s.get('dailyModelTokens') or []:
        for m, v in (e.get('tokensByModel') or {}).items():
            tokens[e['date']][m] = v
    # anciens modèles : le cache n'a plus que leur total. On le répartit sur les jours d'avant le
    # détail, au prorata des messages, les versions se succédant dans le temps (estimation).
    first = min(tokens, default='9999')
    rest = {m: sum(u.get(f) or 0 for f in fields) - sum(t.get(m, 0) for t in tokens.values())
            for m, u in usage.items()}
    rest = {m: v for m, v in rest.items() if v > 0}
    days = sorted(d for d in activity if d < first and msgs(d))
    weight = sum(msgs(d) for d in days)
    if rest and weight:
        groups = defaultdict(list)
        for m in rest:
            groups[model_version(m)].append(m)
        grand, a = sum(rest.values()), 0.0
        for g in sorted(groups):
            b = a + weight * sum(rest[m] for m in groups[g]) / grand
            c = 0.0
            for d in days:
                lo, hi = max(a, c), min(b, c + msgs(d))
                c += msgs(d)
                for m in groups[g] if hi > lo else ():
                    tokens[d][m] = tokens[d].get(m, 0) + rest[m] * (hi - lo) / (b - a)
            a = b

    sessions, estimated = agg.tools['Claude Code']['sessions'], 0.0
    for d in sorted(tokens):
        if d > end or not d.startswith(year):
            continue
        day_total = sum(tokens[d].values()) or 1
        for m, v in tokens[d].items():
            u = usage.get(m) or {}
            parts = [u.get(f) or 0 for f in fields]
            share = [p / sum(parts) for p in parts] if sum(parts) else [0, 0, 1, 0]
            r = msgs(d) * per_msg * v / day_total
            agg.add_day('Claude Code', m, d, [v * factor(m) * x for x in share], r)
            estimated += r
    for d in activity:
        if d <= end and d.startswith(year):
            sessions.update('stats:%s:%d' % (d, i) for i in range((activity[d].get('sessionCount') or 0)))
    # heures : seule la répartition des débuts de session est gardée, on s'en sert pour les réponses
    hc = {int(h): v for h, v in (s.get('hourCounts') or {}).items()}
    for h, v in hc.items():
        agg.hours[h] += estimated * v / (sum(hc.values()) or 1)
    agg.estimated_until = max(agg.estimated_until, end if estimated else '')


# ---------- Codex ----------
def codex(agg):
    base = Path(os.environ.get('CODEX_HOME', HOME / '.codex'))
    files = glob.glob(str(base / 'sessions' / '**' / '*.jsonl*'), recursive=True) + \
        glob.glob(str(base / 'archived_sessions' / '*.jsonl*'))
    for path in files:
        tool, model, sid, threads, found, prev = 'Codex', None, path, {}, False, None
        lines = read_lines(path)
        for line in lines:
            head = line[:220]
            if b'token_usage_record' in head:
                try:
                    d = json.loads(line); p = d['payload']
                except (ValueError, KeyError):
                    continue
                found = True
                u = p.get('usage') or {}
                inp, cr, cw = u.get('input_tokens') or 0, u.get('cached_input_tokens') or 0, u.get('cache_write_input_tokens') or 0
                # convention OpenAI : input_tokens inclut déjà le cache
                agg.add(tool, sid, threads.get(p.get('thread_id'), model), parse_ts(d.get('timestamp')),
                        inp - cr - cw, cw, cr, u.get('output_tokens'), key='x:' + str(p.get('response_id') or id(p)))
            elif b'session_meta' in head or b'thread_settings_applied' in line or b'"turn_context"' in head:
                try:
                    d = json.loads(line)
                except ValueError:
                    continue
                p = d.get('payload') or {}
                if d.get('type') == 'session_meta':
                    sid = p.get('id') or sid
                    meta = json.dumps(p.get('source')) + str(p.get('thread_source'))
                    tool = 'Codex review' if 'review' in meta else 'Sous-agents Codex' if 'subagent' in meta else 'Codex'
                elif p.get('type') == 'thread_settings_applied':
                    model = (p.get('thread_settings') or {}).get('model') or model
                    threads[p.get('thread_id')] = model
                elif d.get('type') == 'turn_context':
                    model = p.get('model') or model
        if not found:
            # anciens rollouts : seulement des token_count cumulés, on prend les deltas
            for line in lines:
                if b'"token_count"' not in line or b'total_token_usage' not in line:
                    continue
                try:
                    d = json.loads(line)
                    t = d['payload']['info']['total_token_usage']
                except (ValueError, KeyError, TypeError):
                    continue
                cur = (t.get('input_tokens') or 0, t.get('cached_input_tokens') or 0, t.get('output_tokens') or 0)
                if cur == prev:
                    continue
                pi, pc, po = prev or (0, 0, 0)
                prev = cur
                di, dc, do = cur[0] - pi, cur[1] - pc, cur[2] - po
                if min(di, dc, do) >= 0:
                    agg.add(tool, sid, model, parse_ts(d.get('timestamp')), di - dc, 0, dc, do)
    return len(files)


# ---------- Hermes ----------
def hermes(agg):
    db_path = Path(os.environ.get('HERMES_HOME', HOME / '.hermes')) / 'state.db'
    if not db_path.exists():
        return 0
    db = open_ro(db_path)
    rows = db.execute('select id, model, started_at, message_count, input_tokens, output_tokens, '
                      'cache_read_tokens, cache_write_tokens from sessions').fetchall()
    per_model = defaultdict(list)
    try:
        for sid, model, i, o, cr, cw in db.execute(
                'select session_id, model, input_tokens, output_tokens, cache_read_tokens, cache_write_tokens '
                'from session_model_usage'):
            per_model[sid].append((model, i, o, cr, cw))
    except sqlite3.OperationalError:
        pass
    for sid, model, started, msgs, i, o, cr, cw in rows:
        ts = parse_ts(started)
        # détail par modèle si dispo, sinon le total de la session
        for j, (m, mi, mo, mcr, mcw) in enumerate(per_model.get(sid) or [(model, i, o, cr, cw)]):
            agg.add('Hermes', sid, m, ts, mi, mcw, mcr, mo, count=(msgs or 1) if j == 0 else 0)
    return len(rows)


# ---------- Gemini CLI ----------
def gemini(agg, folder='.gemini', tool='Gemini CLI'):
    files = glob.glob(str(HOME / folder / 'tmp' / '*' / 'chats' / '*.json'))
    for path in files:
        try:
            d = json.load(open(path, encoding='utf-8'))
        except (ValueError, OSError):
            continue
        for msg in d.get('messages', []) if isinstance(d, dict) else []:
            t = msg.get('tokens') if isinstance(msg, dict) else None
            if not isinstance(t, dict):
                continue
            cached = t.get('cached') or 0
            agg.add(tool, d.get('sessionId') or path, msg.get('model'), parse_ts(msg.get('timestamp')),
                    (t.get('input') or 0) - cached, 0, cached, (t.get('output') or 0) + (t.get('thoughts') or 0),
                    key='%s:%s|%s' % (folder, d.get('sessionId'), msg.get('id')))
    return len(files)


# ---------- Qwen Code (fork de Gemini CLI, même format) ----------
def qwen(agg):
    return gemini(agg, '.qwen', 'Qwen Code')


# ---------- Antigravity (app, IDE et CLI) ----------
# Chaque conversation est une base SQLite ; la table gen_metadata a une ligne par réponse du modèle,
# encodée en protobuf (format non documenté, hérité de Windsurf). Seuls ces champs sont lus :
#   1.19 modèle, 1.9.4.1 horodatage (secondes), 1.4 usage : 2 entrée, 3 sortie (raisonnement compris),
#   4 écriture cache, 5 lecture cache, 11 id de réponse. Aucun texte de conversation n'est décodé.
def pb(buf):
    """Champs de premier niveau d'un message protobuf : [(numéro, entier ou octets)]."""
    out, i = [], 0
    while i < len(buf):
        key, i = _varint(buf, i)
        wt = key & 7
        if wt == 0:
            v, i = _varint(buf, i)
        elif wt == 2:
            n, i = _varint(buf, i)
            v, i = buf[i:i + n], i + n
        elif wt in (1, 5):
            v, i = None, i + (8 if wt == 1 else 4)
        else:
            raise ValueError('protobuf inattendu')
        out.append((key >> 3, v))
    return out


def _varint(buf, i):
    r = s = 0
    while True:
        b = buf[i]
        i += 1
        r |= (b & 0x7f) << s
        s += 7
        if b < 0x80:
            return r, i


def _pb_get(buf, *path):
    """Suit un chemin de champs (1, 4, 2...) ; None si absent."""
    for f in path:
        if not isinstance(buf, bytes):
            return None
        buf = next((v for n, v in pb(buf) if n == f), None)
    return buf


def antigravity(agg):
    files = glob.glob(str(HOME / '.gemini' / 'antigravity*' / 'conversations' / '*.db'))
    for path in files:
        sid = Path(path).stem
        try:
            # immutable : la base peut être ouverte par Antigravity (mode WAL), on lit l'instantané sur disque
            db = sqlite3.connect(Path(path).resolve().as_uri() + '?mode=ro&immutable=1', uri=True)
            rows = db.execute('select idx, data from gen_metadata order by idx').fetchall()
            steps = sorted(v for (m,) in db.execute('select metadata from steps where metadata is not null')
                           for v in [_pb_get(m, 1, 1)] if isinstance(v, int))
            db.close()
        except sqlite3.Error:
            continue
        for k, (idx, data) in enumerate(rows):
            try:
                gen = _pb_get(data, 1)
                usage = dict(pb(_pb_get(gen, 4) or b''))
                sec = _pb_get(gen, 9, 4, 1)
            except (ValueError, IndexError):
                continue
            # shortcut: les versions récentes ne datent plus chaque réponse ; on les répartit sur les
            # étapes datées de la conversation (quelques minutes). À revoir si un champ daté réapparaît.
            if not isinstance(sec, int) and steps:
                sec = steps[round(k * (len(steps) - 1) / max(len(rows) - 1, 1))]
            model = _pb_get(gen, 19)
            model = re.sub(r'-(a|n|low|medium|high|default)$', '', model.decode('utf-8', 'replace')) if model else None
            rid = usage.get(11)
            num = lambda f: usage.get(f) if isinstance(usage.get(f), int) else 0
            agg.add('Antigravity', sid, model, parse_ts(sec), num(2), num(4), num(5), num(3),
                    key='ag:%s' % (rid.hex() if isinstance(rid, bytes) else '%s:%s' % (sid, idx)))
    return len(files)


# ---------- OpenCode ----------
def opencode(agg):
    base = Path(os.environ.get('XDG_DATA_HOME') or HOME / '.local' / 'share') / 'opencode'
    msgs = []
    for path in glob.glob(str(base / 'storage' / 'message' / '*' / '*.json')):
        try:
            msgs.append(json.load(open(path, encoding='utf-8')))
        except (ValueError, OSError):
            pass
    db_path = base / 'opencode.db'
    db = None
    if db_path.exists():  # versions récentes : messages dans SQLite
        try:
            db = open_ro(db_path)
        except sqlite3.Error:  # base illisible : on garde au moins les fichiers JSON
            pass
    if db:
        try:
            msgs += [json.loads(r[0]) for r in db.execute('select data from message')]
        except (sqlite3.Error, ValueError):
            pass
        try:  # 2.x : table session_message, modèle et session hors du JSON
            for mid, sid, created, data in db.execute(
                    "select id, session_id, time_created, data from session_message where type = 'assistant'"):
                try:
                    m = json.loads(data)
                except ValueError:
                    continue
                if isinstance(m, dict):
                    model = m.get('model') if isinstance(m.get('model'), dict) else {}
                    msgs.append(dict(m, id=mid, role='assistant', sessionID=sid, modelID=model.get('id') or m.get('modelID'),
                                     time={'created': created}))
        except sqlite3.Error:
            pass
    for m in msgs:
        t = m.get('tokens') if isinstance(m, dict) and m.get('role') == 'assistant' else None
        if not isinstance(t, dict):
            continue
        c = t.get('cache') or {}
        agg.add('OpenCode', m.get('sessionID'), m.get('modelID'), parse_ts((m.get('time') or {}).get('created')),
                t.get('input'), c.get('write'), c.get('read'), (t.get('output') or 0) + (t.get('reasoning') or 0),
                key='o:' + str(m.get('id')))
    return len(msgs)


# ---------- Cline / Roo Code / Kilo Code (extensions VS Code) ----------
def vscode_agents(agg):
    if sys.platform == 'darwin':
        bases = [HOME / 'Library' / 'Application Support']
    elif os.name == 'nt':
        bases = [Path(os.environ.get('APPDATA', HOME))]
    else:
        bases = [Path(os.environ.get('XDG_CONFIG_HOME') or HOME / '.config')]
    exts = {'saoudrizwan.claude-dev': 'Cline', 'rooveterinaryinc.roo-cline': 'Roo Code', 'kilocode.kilo-code': 'Kilo Code'}
    n = 0
    for base in bases:
        for editor in ('Code', 'Code - Insiders', 'Cursor', 'Windsurf', 'VSCodium'):
            for ext, name in exts.items():
                for path in glob.glob(str(base / editor / 'User' / 'globalStorage' / ext / 'tasks' / '*' / 'ui_messages.json')):
                    n += 1
                    try:
                        items = json.load(open(path, encoding='utf-8'))
                    except (ValueError, OSError):
                        continue
                    for it in items:
                        if not isinstance(it, dict) or it.get('say') != 'api_req_started':
                            continue
                        try:
                            r = json.loads(it.get('text') or '{}')
                        except ValueError:
                            continue
                        agg.add(name, path, r.get('modelId') or 'inconnu', parse_ts(it.get('ts')),
                                r.get('tokensIn'), r.get('cacheWrites'), r.get('cacheReads'), r.get('tokensOut'),
                                key='v:%s|%s' % (path, it.get('ts')))
    return n


# ---------- Mistral Vibe ----------
def vibe(agg):
    base = Path(os.environ.get('VIBE_HOME') or HOME / '.vibe') / 'logs' / 'session'
    n = 0
    # ancien format : un dossier par session, seulement les totaux dans meta.json
    for path in glob.glob(str(base / 'session_*' / 'meta.json')):
        try:
            m = json.load(open(path, encoding='utf-8'))
        except (ValueError, OSError):
            continue
        s = m.get('stats') if isinstance(m, dict) else None
        if not isinstance(s, dict):
            continue
        n += 1
        steps = s.get('steps')
        sid = m.get('session_id') or path
        agg.add('Mistral Vibe', sid, (m.get('config') or {}).get('active_model'), parse_ts(m.get('start_time')),
                s.get('session_prompt_tokens'), 0, 0, s.get('session_completion_tokens'),
                key='vb:%s' % sid, count=steps if isinstance(steps, int) and steps > 0 else 1)
    # nouveau format : unified/<id>/. Vibe replie le journal dans un snapshot à presque chaque
    # fin de tour et n'en garde que 2 segments : le total replié est dans le dernier
    # generations/<gen>/projection-state.json, le journal ne sert qu'aux réponses d'après.
    for sdir in glob.glob(str(base / 'unified' / '*')):
        sdir = Path(sdir)
        gens = sorted(glob.glob(str(sdir / 'generations' / '*' / 'projection-state.json')))
        if not gens and not (sdir / 'journal').is_dir():
            continue
        n += 1
        model, ts, folded = None, None, -1
        try:
            m = json.load(open(sdir / 'meta.json', encoding='utf-8'))
            cfg = m.get('config') or {}
            model, ts = cfg.get('active_model') or cfg.get('model_name'), m.get('start_time')
        except (ValueError, OSError, AttributeError):
            pass
        if gens:  # noms à 16 chiffres : le tri donne la génération la plus récente en dernier
            try:
                ps = json.load(open(gens[-1], encoding='utf-8'))
                s = ps['snapshot']['session']
                u = s.get('token_usage') or {}
                cr = u.get('cached_input_tokens') or 0
                folded = int(ps['snapshot_sequence'])
                # shortcut: Vibe ne garde qu'un total par session, compté au jour de sa création
                agg.add('Mistral Vibe', sdir.name, model, parse_ts(s.get('created_at')), (u.get('input_tokens') or 0) - cr,
                        0, cr, u.get('output_tokens'), key='vg:%s' % sdir.name)
            except (ValueError, OSError, KeyError, TypeError, AttributeError):
                pass
        for path in sorted(glob.glob(str(sdir / 'journal' / '*.jsonl'))):
            try:  # un segment porte le numéro de son premier enregistrement
                if int(Path(path).stem) <= folded:
                    continue  # déjà compté dans le snapshot
            except ValueError:
                pass
            for line in read_lines(path):
                if b'"core_input"' in line and b'time_unix_ms' in line:
                    try:
                        ts = json.loads(line)['payload']['input']['determinism']['time_unix_ms']
                    except (ValueError, KeyError, TypeError):
                        pass
                    continue
                if b'"action_result"' not in line or b'"usage"' not in line:
                    continue
                try:
                    p = json.loads(line)['payload']
                    u = p['result']['result']['usage']
                except (ValueError, KeyError, TypeError):
                    continue
                if not isinstance(u, dict):
                    continue
                cr, cw = u.get('cached_input_tokens') or 0, u.get('cache_write_tokens') or 0
                # convention OpenAI : input_tokens inclut déjà le cache
                agg.add('Mistral Vibe', sdir.name, model, parse_ts(ts), (u.get('input_tokens') or 0) - cr - cw,
                        cw, cr, u.get('output_tokens'), key='vu:%s|%s' % (sdir.name, p.get('action_id')))
    return n


PROVIDERS = [('Claude Code', claude_code), ('Codex', codex), ('Hermes', hermes), ('Gemini CLI', gemini), ('Antigravity', antigravity), ('Qwen Code', qwen),
             ('OpenCode', opencode), ('Mistral Vibe', vibe), ('Cline / Roo / Kilo', vscode_agents)]


def main():
    ap = argparse.ArgumentParser(description='AI Wrapped : collecteur local')
    ap.add_argument('--year', type=int, default=datetime.now().year)
    ap.add_argument('--out', default='ai-wrapped.json')
    a = ap.parse_args()
    if hasattr(sys.stderr, 'reconfigure'):
        sys.stderr.reconfigure(errors='replace')  # consoles Windows sans UTF-8
    agg = Agg(a.year)
    for name, fn in PROVIDERS:
        try:
            n = fn(agg)
            print(f'  {name:20} {n:>6} ' + t('fichiers lus', 'files read') if n else f'  {name:20} ' + t('non trouvé', 'not found'), file=sys.stderr)
        except Exception as e:  # un provider cassé ne bloque pas les autres
            print(f'  {name:20} ' + t('erreur', 'error') + f' : {e}', file=sys.stderr)
    data = agg.dump()
    total = sum(t['tokens'] for t in data['tools'].values())
    with open(a.out, 'w', encoding='utf-8') as f:
        json.dump(data, f)
    out = os.path.abspath(a.out)
    print(t(f'\n{total:,} tokens en {a.year}. Fichier écrit : {out}'.replace(',', ' '),
            f'\n{total:,} tokens in {a.year}. File written: {out}'), file=sys.stderr)
    print(t('Dépose-le sur le site pour générer ton Wrapped.', 'Drop it on the site to make your Wrapped.'), file=sys.stderr)


if __name__ == '__main__':
    main()
