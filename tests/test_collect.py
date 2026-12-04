"""Test de bout en bout de collect.py sur macOS, Linux et Windows.

Crée un faux dossier personnel (avec espace et accent dans le nom) contenant un log
par agent, lance le collecteur dessus et vérifie les totaux. Sans dépendance :
python -m unittest discover tests
"""
import json, os, sqlite3, subprocess, sys, tempfile, unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[1] / 'web' / 'public' / 'collect.py'
TS = '2026-05-01T10:00:00.000Z'
MS = 1777629600000  # 2026-05-01 10:00 UTC en millisecondes


def pb_varint(n):
    out = b''
    while True:
        b, n = n & 0x7f, n >> 7
        out += bytes([b | (0x80 if n else 0)])
        if not n:
            return out


def pb(*fields):
    """Encode un message protobuf : (numéro, int | bytes | str)."""
    out = b''
    for num, v in fields:
        if isinstance(v, int):
            out += pb_varint(num << 3) + pb_varint(v)
        else:
            v = v.encode() if isinstance(v, str) else v
            out += pb_varint(num << 3 | 2) + pb_varint(len(v)) + v
    return out


def write(path, content):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content if isinstance(content, str) else json.dumps(content), encoding='utf-8')


def fake_home(home):
    # Claude Code : 100 + 20 + 1000 + 10 = 1130
    write(home / '.claude' / 'projects' / 'p' / 's.jsonl', json.dumps({
        'sessionId': 's1', 'timestamp': TS, 'requestId': 'q1',
        'message': {'id': 'm1', 'model': 'claude-opus-5-5', 'usage': {
            'input_tokens': 100, 'cache_creation_input_tokens': 20,
            'cache_read_input_tokens': 1000, 'output_tokens': 10}}}) + '\n')
    # Codex : input 500 (dont 300 en cache) + 50 en sortie = 550
    write(home / '.codex' / 'sessions' / '2026' / '05' / '01' / 'rollout.jsonl', '\n'.join(json.dumps(x) for x in [
        {'timestamp': TS, 'type': 'session_meta', 'payload': {'id': 'c1', 'source': 'cli'}},
        {'timestamp': TS, 'type': 'turn_context', 'payload': {'model': 'gpt-6.1-sol'}},
        {'timestamp': TS, 'type': 'token_usage_record', 'payload': {'response_id': 'r1', 'usage': {
            'input_tokens': 500, 'cached_input_tokens': 300, 'output_tokens': 50}}},
    ]) + '\n')
    # Gemini CLI : 200 en entrée (dont 50 en cache) + 20 + 5 = 225
    write(home / '.gemini' / 'tmp' / 'h' / 'chats' / 'session.json', {'sessionId': 'g1', 'messages': [
        {'id': '1', 'model': 'gemini-3-pro', 'timestamp': TS,
         'tokens': {'input': 200, 'output': 20, 'cached': 50, 'thoughts': 5}}]})
    # OpenCode : 300 + 30 = 330
    write(home / '.local' / 'share' / 'opencode' / 'storage' / 'message' / 'ses' / 'msg.json', {
        'id': 'o1', 'role': 'assistant', 'sessionID': 'ses', 'modelID': 'deepseek-v4', 'time': {'created': MS},
        'tokens': {'input': 300, 'output': 30, 'reasoning': 0, 'cache': {'read': 0, 'write': 0}}})
    # OpenCode 2.x (SQLite, table session_message) : 500 + 100 en cache + 50 = 650
    db_path = home / '.local' / 'share' / 'opencode' / 'opencode.db'
    db = sqlite3.connect(str(db_path))
    db.execute('create table session_message (id, session_id, type, seq, time_created, time_updated, data)')
    db.executemany('insert into session_message values (?,?,?,?,?,?,?)', [
        ('o2', 'ses2', 'assistant', 1, MS, MS, json.dumps({'model': {'id': 'glm-5.3', 'providerID': 'opencode'},
         'tokens': {'input': 500, 'output': 40, 'reasoning': 10, 'cache': {'read': 100, 'write': 0}}})),
        ('o3', 'ses2', 'user', 0, MS, MS, json.dumps({'tokens': {'input': 9999}}))])
    db.commit(); db.close()
    # Mistral Vibe, ancien format : 1000 + 100 = 1100
    write(home / '.vibe' / 'logs' / 'session' / 'session_20260501_100000_ab' / 'meta.json', {
        'session_id': 'v1', 'start_time': TS, 'config': {'active_model': 'devstral-2'},
        'stats': {'steps': 3, 'session_prompt_tokens': 1000, 'session_completion_tokens': 100}})
    # Mistral Vibe, nouveau format : snapshot replié jusqu'à l'enregistrement 2 (3000 dont 1000 en cache + 200 = 3200),
    # puis le segment d'après (800 dont 600 en cache + 20 = 820). Le segment 1, déjà replié, est ignoré.
    vu = home / '.vibe' / 'logs' / 'session' / 'unified' / 'v2'
    write(vu / 'meta.json', {'start_time': TS, 'config': {'active_model': 'devstral-2'}})
    write(vu / 'generations' / '0000000000000002' / 'projection-state.json', {
        'projection_state_version': 1, 'session_id': 'v2', 'snapshot_sequence': 2, 'watermark': 0,
        'snapshot': {'session': {'id': 'v2', 'created_at': MS, 'updated_at': MS, 'token_usage': {
            'input_tokens': 3000, 'output_tokens': 200, 'total_tokens': 3200, 'cached_input_tokens': 1000}}}})

    def segment(action_id, inp, cached, out):
        return '\n'.join(json.dumps(x) for x in [
            {'type': 'core_input', 'payload': {'input': {'determinism': {'time_unix_ms': MS}}}},
            {'type': 'action_result', 'payload': {'action_id': action_id, 'result': {'type': 'completion_succeeded', 'result': {
                'usage': {'input_tokens': inp, 'cached_input_tokens': cached, 'cache_write_tokens': 0, 'output_tokens': out}}}}},
        ]) + '\n'
    write(vu / 'journal' / '0000000000000001.jsonl', segment('a0', 5000, 0, 500))
    write(vu / 'journal' / '0000000000000003.jsonl', segment('a1', 800, 600, 20))
    # Hermes (SQLite) : 400 + 40 = 440
    db_path = home / '.hermes' / 'state.db'
    db_path.parent.mkdir(parents=True)
    db = sqlite3.connect(str(db_path))
    db.execute('create table sessions (id, model, started_at, message_count, input_tokens, output_tokens, '
               'cache_read_tokens, cache_write_tokens)')
    db.execute('insert into sessions values (?,?,?,?,?,?,?,?)', ('h1', 'claude-sonnet-5-5', MS / 1000, 2, 400, 40, 0, 0))
    db.commit(); db.close()
    # Antigravity (SQLite + protobuf) : 700 + 300 en cache + 70 = 1070, puis 100 + 10 = 110 (daté par les étapes)
    db_path = home / '.gemini' / 'antigravity-ide' / 'conversations' / 'conv1.db'
    db_path.parent.mkdir(parents=True)
    db = sqlite3.connect(str(db_path))
    db.execute('create table gen_metadata (idx integer primary key, data blob, size integer)')
    db.execute('create table steps (idx integer primary key, metadata blob)')
    usage1 = pb((1, 1020), (2, 700), (3, 70), (5, 300), (9, 50), (10, 20), (11, 'r1'))
    gen1 = pb((4, usage1), (9, pb((4, pb((1, MS // 1000), (2, 0))))), (19, 'gemini-3.8-flash-n'))
    gen2 = pb((4, pb((2, 100), (3, 10), (11, 'r2'))), (19, 'gemini-3.8-flash-n'))
    db.executemany('insert into gen_metadata values (?,?,0)', [(0, pb((1, gen1))), (1, pb((1, gen2)))])
    db.executemany('insert into steps values (?,?)', [(0, pb((1, pb((1, MS // 1000))))), (1, pb((1, pb((1, MS // 1000 + 60)))))])
    db.commit(); db.close()
    # Cline : 60 + 6 = 66, posé aux trois emplacements possibles (un seul est lu par OS)
    ui = [{'say': 'api_req_started', 'ts': MS, 'text': json.dumps(
        {'modelId': 'mistral-large', 'tokensIn': 60, 'tokensOut': 6, 'cacheReads': 0, 'cacheWrites': 0})}]
    tail = Path('Code') / 'User' / 'globalStorage' / 'saoudrizwan.claude-dev' / 'tasks' / '1' / 'ui_messages.json'
    for base in (home / 'Library' / 'Application Support', home / '.config', home / 'AppData' / 'Roaming'):
        write(base / tail, ui)


class CollectTest(unittest.TestCase):
    def test_all_providers(self):
        with tempfile.TemporaryDirectory() as tmp:
            home = Path(tmp) / 'dossier perso é'
            fake_home(home)
            env = {k: v for k, v in os.environ.items()
                   if not k.startswith('XDG_') and k not in ('CLAUDE_CONFIG_DIR', 'CODEX_HOME', 'HERMES_HOME', 'VIBE_HOME')}
            # Path.home() lit HOME sous Unix et USERPROFILE sous Windows
            env.update(HOME=str(home), USERPROFILE=str(home), APPDATA=str(home / 'AppData' / 'Roaming'))
            out = Path(tmp) / 'out.json'
            r = subprocess.run([sys.executable, str(SCRIPT), '--year', '2026', '--out', str(out)],
                               env=env, capture_output=True)
            self.assertEqual(r.returncode, 0, r.stderr.decode('utf-8', 'replace'))
            self.assertNotIn(b'erreur', r.stderr)
            self.assertNotIn(b'error', r.stderr)
            data = json.loads(out.read_text(encoding='utf-8'))
            tools = {k: v['tokens'] for k, v in data['tools'].items()}
            self.assertEqual(tools, {'Claude Code': 1130, 'Codex': 550, 'Gemini CLI': 225,
                                     'OpenCode': 980, 'Hermes': 440, 'Cline': 66, 'Antigravity': 1180,
                                     'Mistral Vibe': 5120})
            self.assertEqual(sum(data['days'].values()), 9691)
            self.assertEqual(data['models']['gemini-3.8-flash'], {'input': 800, 'cache_write': 0, 'cache_read': 300, 'output': 80})
            self.assertEqual(data['models']['glm-5.3'], {'input': 500, 'cache_write': 0, 'cache_read': 100, 'output': 50})
            self.assertEqual(data['models']['devstral-2'], {'input': 3200, 'cache_write': 0, 'cache_read': 1600, 'output': 320})
            self.assertEqual(data['models']['gpt-6.1-sol'], {'input': 200, 'cache_write': 0, 'cache_read': 300, 'output': 50})

    def test_claude_stats_cache(self):
        """Jours effacés par Claude Code : repris du cache de /stats, dédoublonné."""
        with tempfile.TemporaryDirectory() as tmp:
            home = Path(tmp) / 'home'
            usage = {'input_tokens': 100, 'cache_creation_input_tokens': 20,
                     'cache_read_input_tokens': 1000, 'output_tokens': 10}
            # la même réponse sur deux lignes : le cache la compte deux fois, d'où un facteur 0,5
            line = json.dumps({'sessionId': 's1', 'timestamp': TS, 'requestId': 'q1',
                               'message': {'id': 'm1', 'model': 'claude-opus-5-5', 'usage': usage}})
            write(home / '.claude' / 'projects' / 'p' / 's.jsonl', line + '\n' + line + '\n')
            write(home / '.claude' / 'stats-cache.json', {
                'lastComputedDate': '2026-03-31',
                'dailyActivity': [{'date': '2026-02-01', 'messageCount': 10, 'sessionCount': 2},
                                  {'date': '2026-03-10', 'messageCount': 10, 'sessionCount': 1}],
                'dailyModelTokens': [{'date': '2026-03-10', 'tokensByModel': {'claude-opus-5-5': 2000}}],
                'modelUsage': {
                    'claude-opus-5-5': {'inputTokens': 0, 'cacheCreationInputTokens': 0,
                                        'cacheReadInputTokens': 1600, 'outputTokens': 400},
                    # plus de détail par jour : réparti sur les jours d'avant
                    'claude-opus-4-5-20251101': {'inputTokens': 0, 'cacheCreationInputTokens': 0,
                                                 'cacheReadInputTokens': 400, 'outputTokens': 0}},
                'hourCounts': {'9': 3}})
            env = {k: v for k, v in os.environ.items()
                   if not k.startswith('XDG_') and k not in ('CLAUDE_CONFIG_DIR', 'CODEX_HOME', 'HERMES_HOME')}
            env.update(HOME=str(home), USERPROFILE=str(home), APPDATA=str(home / 'AppData' / 'Roaming'))
            out = Path(tmp) / 'out.json'
            r = subprocess.run([sys.executable, str(SCRIPT), '--year', '2026', '--out', str(out)],
                               env=env, capture_output=True)
            self.assertEqual(r.returncode, 0, r.stderr.decode('utf-8', 'replace'))
            data = json.loads(out.read_text(encoding='utf-8'))
            self.assertEqual(data['tools']['Claude Code'], {'tokens': 1130 + 1000 + 200, 'sessions': 4})
            self.assertEqual(data['days']['2026-02-01'], 200)
            self.assertEqual(data['days']['2026-03-10'], 1000)
            self.assertEqual(data['models']['claude-opus-5-5'],
                             {'input': 100, 'cache_write': 20, 'cache_read': 1800, 'output': 210})
            self.assertEqual(data['models']['claude-opus-4-5']['cache_read'], 200)
            self.assertEqual(data['estimated_until'], '2026-03-31')


if __name__ == '__main__':
    unittest.main()
