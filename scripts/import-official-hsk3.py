"""Imports official HSK 3.0 syllabus vocabulary and grammar from CLEC's published PDF.

Source: https://www.chinesetest.cn/ -> Test Syllabus
https://hsk.cn-bj.ufileos.com/3.0/%E6%96%B0%E7%89%88HSK%E8%80%83%E8%AF%95%E5%A4%A7%E7%BA%B21219.pdf
Vietnamese glosses are joined from CVDICT (CC BY-SA 4.0, Phong Phan); unmatched entries
keep NULL meaning instead of a fabricated translation.
Usage: python scripts/import-official-hsk3.py <path-to-syllabus.pdf>
"""
import re
import sys
import unicodedata
from collections import defaultdict
from datetime import datetime, timezone
import pymupdf
import urllib.request

CVDICT_URL = 'https://raw.githubusercontent.com/ph0ngp/CVDICT/main/CVDICT.u8'
NOW = datetime.now(timezone.utc).isoformat(timespec='milliseconds').replace('+00:00', 'Z')
SRC = 'official_hsk3_syllabus'


def sql(v):
    if v is None:
        return 'NULL'
    return "'" + str(v).replace("'", "''") + "'"


def plain_pinyin(p):
    s = p.lower().replace('ü', 'v')
    s = re.sub(r'[1-5]', '', s)
    s = unicodedata.normalize('NFD', s)
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    s = s.replace('v', 'u')
    return re.sub(r'[^a-z0-9]', '', s)


def load_cvdict():
    with urllib.request.urlopen(CVDICT_URL, timeout=60) as r:
        text = r.read().decode('utf-8')
    index = {}
    for line in text.split('\n'):
        m = re.match(r'^(\S+)\s+(\S+)\s+\[([^\]]+)\]\s+/([^/]+)/', line)
        if not m:
            continue
        _, simplified, pinyin, meaning = m.groups()
        key = (simplified, plain_pinyin(pinyin))
        if key not in index:
            index[key] = '; '.join(x.strip() for x in meaning.split(';') if x.strip())[:240]
    return index


def parse_vocab(doc):
    rows = {}
    for page_no in range(len(doc)):
        text = doc[page_no].get_text()
        if '序号' not in text or '词语' not in text or '拼音' not in text:
            continue
        words = [(x0, y0, word) for x0, y0, x1, y1, word, *_ in doc[page_no].get_text('words')
                 if 82 <= y0 <= 790 and word not in ('汉考国际', '汉', '际')]
        seqs = sorted((y0, int(w)) for x0, y0, w in words if x0 < 140 and re.fullmatch(r'\d+', w))
        for seq_y, seq in seqs:
            cols = {'level': '', 'word': '', 'pinyin': '', 'pos': ''}
            for x0, y0, w in words:
                if abs(y0 - seq_y) > 7:
                    continue
                if 140 <= x0 < 210:
                    cols['level'] += w
                elif 210 <= x0 < 300:
                    cols['word'] += w
                elif 300 <= x0 < 420:
                    cols['pinyin'] += w
                elif 420 <= x0 < 520:
                    cols['pos'] += w
            level_match = re.match(r'(\d)', cols['level'])
            if not level_match or not cols['word'] or not cols['pinyin']:
                continue
            rows[seq] = {
                'level': int(level_match.group(1)),
                'word': re.sub(r'\d+$', '', cols['word']),
                'pinyin': cols['pinyin'].strip(),
                'pos': cols['pos'].strip() or None,
            }
    return [rows[k] for k in sorted(rows)]


def parse_grammar(doc):
    # PDF page index = printed page + 3 (TOC: grammar outline printed 382-403)
    ranges = [(385, 388, 1), (388, 391, 2), (391, 394, 3), (394, 397, 4),
              (397, 400, 5), (400, 402, 6), (402, 406, 7)]
    out = {}
    for start, end, level in ranges:
        for page_no in range(start, min(end, len(doc))):
            lines = [l.strip() for l in doc[page_no].get_text().split('\n') if l.strip()]
            # Keep only content lines between header and watermark/footer
            cleaned = [l for l in lines if l not in ('类别', '类别名称', '细目', '语法内容', '汉考国际', '汉', '际')
                       and not re.fullmatch(r'\d{3}', l)]
            # Join consecutive content chunks and keep table-cell-like strings as grammar items
            for chunk in cleaned:
                if len(chunk) < 2 or len(chunk) > 220:
                    continue
                if chunk.startswith('HSK') or '考试大纲' in chunk:
                    continue
                if re.fullmatch(r'[\d（）()]+', chunk):
                    continue
                if chunk in {'语素', '词类', '短语', '句子成分', '句子的类型', '特殊句型',
                             '复句', '动作的态', '特殊表达法', '主语', '谓语', '宾语',
                             '定语', '状语', '补语', '句型', '句类', '名词', '动词',
                             '形容词', '副词', '代词', '数词', '量词', '介词', '连词',
                             '助词', '叹词', '拟声词', '前缀', '后缀'}:
                    continue
                key = (level, chunk)
                if key not in out:
                    out[key] = {'level': level, 'title': chunk[:120], 'structure': chunk[:240]}
    return list(out.values())


def main():
    pdf_path = sys.argv[1]
    doc = pymupdf.open(pdf_path)
    cvdict = load_cvdict()
    vocab = parse_vocab(doc)
    grammar = parse_grammar(doc)
    if len(vocab) < 1000:
        raise RuntimeError(f'Unexpectedly few vocabulary rows parsed: {len(vocab)}')

    statements = [
        '-- Migration 0008: Official HSK 3.0 syllabus content (CLEC, 2025-11) + CVDICT Vietnamese glosses',
        '-- Replaces self-authored seed content; Vietnamese meanings are joined, never invented.',
        "DELETE FROM user_favorites WHERE entry_id IN (SELECT id FROM vocabulary WHERE source IN ('self_authored', 'cvdict_starter'));",
        "DELETE FROM lesson_vocabulary WHERE vocabulary_id IN (SELECT id FROM vocabulary WHERE source IN ('self_authored', 'cvdict_starter'));",
        "DELETE FROM vocabulary WHERE source IN ('self_authored', 'cvdict_starter');",
        "DELETE FROM grammar_favorites WHERE grammar_id IN (SELECT id FROM grammar WHERE source = 'self_authored');",
        "DELETE FROM lesson_grammar WHERE grammar_id IN (SELECT id FROM grammar WHERE source = 'self_authored');",
        "DELETE FROM grammar_examples WHERE grammar_id IN (SELECT id FROM grammar WHERE source = 'self_authored');",
        "DELETE FROM grammar WHERE source = 'self_authored';",
        "DELETE FROM lesson_vocabulary;",
        "DELETE FROM lesson_grammar;",
    ]

    matched = 0
    for i, v in enumerate(vocab, 1):
        meaning = cvdict.get((v['word'], plain_pinyin(v['pinyin'])))
        if meaning:
            matched += 1
        statements.append(
            'INSERT OR IGNORE INTO vocabulary (id, simplified, traditional, pinyin, pinyin_plain, '
            'vietnamese_meaning, part_of_speech, hsk_level, syllabus_version, topic, '
            'example_chinese, example_pinyin, example_vietnamese, source, is_official, created_at, updated_at) VALUES ('
            + ', '.join([
                sql(f'official-hsk3-v-{i:05d}'), sql(v['word']), 'NULL', sql(v['pinyin']),
                sql(plain_pinyin(v['pinyin'])), sql(meaning), sql(v['pos']), str(v['level']),
                sql('3.0'), 'NULL', 'NULL', 'NULL', 'NULL', sql(SRC), '1', sql(NOW), sql(NOW),
            ]) + ');'
        )

    for i, g in enumerate(grammar, 1):
        statements.append(
            'INSERT OR IGNORE INTO grammar (id, title, pinyin, structure, usage_vi, hsk_level, '
            'syllabus_version, category, common_mistakes_vi, comparison_vi, source, is_official, created_at, updated_at) VALUES ('
            + ', '.join([
                sql(f'official-hsk3-g-{i:05d}'), sql(g['title']), 'NULL', sql(g['structure']),
                'NULL', str(g['level']), sql('3.0'), sql('HSK 3.0 语法大纲'), 'NULL', 'NULL',
                sql(SRC), '1', sql(NOW), sql(NOW),
            ]) + ');'
        )

    # Link HSK 1 official vocabulary to starter lesson
    statements.append(
        "INSERT OR IGNORE INTO lesson_vocabulary (lesson_id, vocabulary_id, sort_order) "
        "SELECT 'hsk3-l1-u1-l1', id, ROW_NUMBER() OVER (ORDER BY simplified) "
        "FROM vocabulary WHERE source = 'official_hsk3_syllabus' AND hsk_level = 1;"
    )

    output = 'migrations/0009_official_hsk3_complete.sql'
    with open(output, 'w', encoding='utf-8') as f:
        f.write('\n'.join(statements) + '\n')
    print(f'Generated {output}: {len(vocab)} official HSK 3.0 words ({matched} with CVDICT Vietnamese gloss), {len(grammar)} grammar outline rows.')


if __name__ == '__main__':
    main()
