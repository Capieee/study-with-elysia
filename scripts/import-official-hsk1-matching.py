"""Extracts official HSK 1 sample reading Part 2 (Q26-30 matching, options A-F) into migration 0014."""
import os
import re
import pymupdf

NOW = '2026-12-31T00:00:00.000Z'
OUT = 'migrations/0015_official_hsk1_matching_clean.sql'


def sql(v):
    return "'" + str(v).replace("'", "''") + "'"


def main():
    tmp = os.path.join(os.environ.get('TEMP', '.'), 'opencode')
    doc = pymupdf.open(os.path.join(tmp, 'hsk1-sample.pdf'))
    page = doc[10]  # printed page 7
    words = page.get_text('words')

    def han_at(xmin, xmax, ymid, tol=10):
        picked = [w for w in words if xmin <= w[0] < xmax and abs((w[1] + w[3]) / 2 - ymid) <= tol
                  and re.search(r'[\u3400-\u9fff0-9:：，。？！]', w[4])]
        picked.sort(key=lambda w: w[0])
        text = ''.join(w[4] for w in picked)
        return re.sub(r'([，。？！])\1+', r'\1', text)

    # Right column options A-F aligned with example + Q26-30 baselines
    rows = [(172, 'A'), (248, 'B'), (310, 'C'), (373, 'D'), (435, 'E'), (497, 'F')]
    options = {letter: han_at(400, 520, y + 10, tol=13) for y, letter in rows}
    if any(not v for v in options.values()):
        raise RuntimeError(f'Missing option text: {options}')

    q_rows = [(252, 26), (314, 27), (377, 28), (439, 29), (507, 30)]
    questions = []
    for y, num in q_rows:
        prompt = han_at(110, 300, y, tol=22)
        if not prompt:
            raise RuntimeError(f'Missing prompt for Q{num}')
        questions.append((num, prompt))

    answers_doc = pymupdf.open(os.path.join(tmp, 'hsk1-answers.pdf'))
    m = re.search(r'第二部分\s*26．([A-F])\s*27．([A-F])\s*28．([A-F])\s*29．([A-F])\s*30．([A-F])',
                  answers_doc[0].get_text())
    if not m:
        raise RuntimeError('Could not parse official answer key for Q26–30')
    answers = {26 + i: key for i, key in enumerate(m.groups())}

    statements = ['-- Migration 0015: Clean duplicate punctuation from official HSK 1 matching questions']
    for num, prompt in questions:
        statements.append(
            'UPDATE exam_matching_questions SET prompt_zh = ' + sql(prompt)
            + ', option_a = ' + sql(options['A'])
            + ', option_b = ' + sql(options['B'])
            + ', option_c = ' + sql(options['C'])
            + ', option_d = ' + sql(options['D'])
            + ', option_e = ' + sql(options['E'])
            + ', option_f = ' + sql(options['F'])
            + ' WHERE id = ' + sql(f'official-hsk1-m{num}') + ';'
        )
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write('\n'.join(statements) + '\n')
    print(f'Generated {OUT}: {len(questions)} matching questions, options={options}')
    for num, prompt in questions:
        print(f'  Q{num}: {prompt} -> {answers[num]} ({options[answers[num]]})')


if __name__ == '__main__':
    main()
