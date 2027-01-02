"""Fetches only the official HSK 1 sample paper + answer PDF from chinesetest.cn's 395 MB ZIP via HTTP Range."""
import os
import struct
import urllib.request
import zlib

URL = 'https://hsk-sample-1409982902.cos.ap-beijing.myqcloud.com/HSK3.0.zip'
OUT_DIR = os.path.join(os.environ.get('TEMP', '.'), 'opencode')


def range_get(start, end=None):
    spec = f'bytes={start}' if end is None else f'bytes={start}-{end}'
    req = urllib.request.Request(URL, headers={'Range': spec})
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()


def list_entries():
    tail = range_get(-65536)
    eocd = tail.rfind(b'PK\x05\x06')
    cd_size, cd_off = struct.unpack_from('<II', tail, eocd + 12)
    cd = range_get(cd_off, cd_off + cd_size - 1)
    entries = []
    i = 0
    while i + 46 <= len(cd) and cd[i:i + 4] == b'PK\x01\x02':
        vals = struct.unpack_from('<HHHHHHIIIHHHHHII', cd, i + 4)
        method, csize, usize, nlen, elen, clen, off = vals[3], vals[7], vals[8], vals[9], vals[10], vals[11], vals[15]
        name_bytes = cd[i + 46:i + 46 + nlen]
        try:
            name = name_bytes.decode('utf-8')
        except UnicodeDecodeError:
            name = name_bytes.decode('gbk', 'replace')
        entries.append((name, method, csize, usize, off))
        i += 46 + nlen + elen + clen
    return entries


def extract(entry, target):
    name, method, csize, usize, off = entry
    header = range_get(off, off + 30)
    nlen, elen = struct.unpack_from('<HH', header, 26)
    data = range_get(off + 30 + nlen + elen, off + 30 + nlen + elen + csize - 1)
    raw = zlib.decompress(data, -15) if method == 8 else data
    assert len(raw) == usize, f'size mismatch for {name}'
    with open(target, 'wb') as f:
        f.write(raw)
    print(f'Extracted {name} -> {target} ({usize} bytes)')


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    entries = list_entries()
    print(f'ZIP has {len(entries)} entries')
    for entry in entries:
        name = entry[0]
        if 'HSK（一级）样卷答案.pdf' in name:
            extract(entry, os.path.join(OUT_DIR, 'hsk1-answers.pdf'))
        elif 'HSK（一级）样卷.pdf' in name:
            extract(entry, os.path.join(OUT_DIR, 'hsk1-sample.pdf'))


if __name__ == '__main__':
    main()
