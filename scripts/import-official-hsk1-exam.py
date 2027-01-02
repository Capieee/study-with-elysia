"""Extracts official HSK 1 sample reading Part 4 (Q36-40) + official answer key into migration SQL.

Sources fetched via scripts/fetch-official-hsk1-sample.py from chinesetest.cn's HSK3.0.zip:
  HSK/HSK（一级）样卷.pdf and HSK/HSK（一级）样卷答案.pdf
"""
import os
import re
import pymupdf

NOW = '2026-12-31T00:00:00.000Z'
OUT = 'migrations/0013_official_hsk1_exam.sql'


def sql(v):
    return "'" + str(v).replace("'", "''") + "'"


def han_lines(page):
    return [l.strip() for l in page.get_text().split('\n')
            if re.search(r'[\u3400-\u9fff]', l)]


def main():
    tmp = os.path.join(os.environ.get('TEMP', '.'), 'opencode')
    doc = pymupdf.open(os.path.join(tmp, 'hsk1-sample.pdf'))
    answers_doc = pymupdf.open(os.path.join(tmp, 'hsk1-answers.pdf'))

    answer_text = answers_doc[0].get_text()
    m = re.search(r'第四部分\s*36．([A-C])\s*37．([A-C])\s*38．([A-C])\s*39．([A-C])\s*40．([A-C])', answer_text)
    if not m:
        raise RuntimeError('Could not parse official answer key for Q36–40')
    answers = {36 + i: key for i, key in enumerate(m.groups())}

    raw_lines = [l.strip() for l in doc[12].get_text().split('\n') if l.strip()]
    lines = [l for l in raw_lines
             if re.search(r'[\u3400-\u9fff]', l) or re.fullmatch(r'[ABC★]|(?:3[6-9]|40)．', l)
             or re.match(r'^[ABC]\s*\d', l)]
    text = '\n'.join(lines)
    blocks = re.split(r'(?=\b(?:3[6-9]|40)．)', text)
    questions = []
    for block in blocks:
        qm = re.match(r'(3[6-9]|40)．\s*([\s\S]*)$', block)
        if not qm:
            continue
        num = int(qm.group(1))
        body = qm.group(2)
        parts = body.split('★')
        if len(parts) != 2:
            continue
        question_lead = parts[1].split('A', 1)[0]
        prompt = ''.join((parts[0] + question_lead).split())
        tail = 'A' + parts[1].split('A', 1)[1]
        opt_matches = list(re.finditer(r'([ABC])\s*([\u3400-\u9fff0-9：:、，。？！"\s]+?)(?=[ABC]\s*[\u3400-\u9fff0-9]|$)', tail))
        if len(opt_matches) != 3:
            continue
        options = {k: ''.join(v.split()) for k, v in ((x.group(1), x.group(2)) for x in opt_matches)}
        questions.append((num, prompt, options['A'], options['B'], options['C'], answers[num]))

    if len(questions) != 5:
        raise RuntimeError(f'Expected 5 questions, got {len(questions)}: {questions}')

    statements = [
        '-- Migration 0013: Official HSK 1 sample exam reading Part 4 (Q36-40) + official answer key',
        'CREATE TABLE IF NOT EXISTS exam_questions (',
        '  id TEXT PRIMARY KEY,',
        '  source TEXT NOT NULL DEFAULT \'official_hsk1_sample\',',
        '  syllabus_version TEXT NOT NULL DEFAULT \'3.0\',',
        '  skill TEXT NOT NULL CHECK (skill IN (\'reading\', \'listening\')),',
        '  prompt_zh TEXT NOT NULL,',
        '  option_a TEXT NOT NULL, option_b TEXT NOT NULL, option_c TEXT NOT NULL,',
        '  correct_option TEXT NOT NULL CHECK (correct_option IN (\'A\', \'B\', \'C\')),',
        '  is_official INTEGER NOT NULL DEFAULT 1',
        ');',
        'CREATE TABLE IF NOT EXISTS exam_attempts (',
        '  id TEXT PRIMARY KEY,',
        '  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,',
        '  correct_count INTEGER NOT NULL,',
        '  total_questions INTEGER NOT NULL,',
        '  answers_json TEXT NOT NULL,',
        '  created_at TEXT NOT NULL',
        ');',
    ]
    for num, prompt, a, b, c, ans in questions:
        statements.append(
            'INSERT OR IGNORE INTO exam_questions (id, source, syllabus_version, skill, prompt_zh, option_a, option_b, option_c, correct_option, is_official) VALUES ('
            + ', '.join([sql(f'official-hsk1-q{num}'), sql('official_hsk1_sample'), sql('3.0'),
                         sql('reading'), sql(prompt), sql(a), sql(b), sql(c), sql(ans), '1']) + ');'
        )
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write('\n'.join(statements) + '\n')
    print(f'Generated {OUT}: {len(questions)} official HSK 1 reading questions.')
    for num, prompt, a, b, c, ans in questions:
        print(f'  Q{num}: {prompt[:45]}… A={a[:20]} B={b[:20]} C={c[:20]} ans={ans}')


if __name__ == '__main__':
    main()
