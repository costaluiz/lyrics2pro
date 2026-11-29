import sys

def varint(b, i):
    r = s = 0
    while True:
        c = b[i]; i += 1
        r |= (c & 0x7f) << s; s += 7
        if c < 0x80: return r, i

def parse(b):
    i, out = 0, []
    while i < len(b):
        k, i = varint(b, i)
        f, w = k >> 3, k & 7
        if f == 0: raise ValueError
        if w == 0: v, i = varint(b, i)
        elif w == 1:
            v = b[i:i+8]; i += 8
            if i > len(b): raise ValueError
        elif w == 5:
            v = b[i:i+4]; i += 4
            if i > len(b): raise ValueError
        elif w == 2:
            n, i = varint(b, i); v = b[i:i+n]; i += n
            if i > len(b): raise ValueError
        else: raise ValueError
        out.append((f, w, v))
    return out

def show(b, d=0, maxd=99):
    for f, w, v in parse(b):
        pad = '  ' * d
        if w == 2:
            sub = None
            if d < maxd:
                try:
                    sub = parse(v) if v else None
                    # heuristic: printable strings
                    if sub and all(32 <= c < 127 for c in v[:40]) and len(v) > 2:
                        sub = None
                except Exception:
                    sub = None
            if sub:
                print(f"{pad}{f} {{  # len {len(v)}")
                show(v, d + 1, maxd)
                print(f"{pad}}}")
            else:
                s = v[:90]
                print(f"{pad}{f}: {s!r}{'...' if len(v)>90 else ''}")
        elif w == 0: print(f"{pad}{f}: {v}")
        else:
            import struct
            fv = struct.unpack('<d' if w == 1 else '<f', v)[0]
            print(f"{pad}{f}: {fv} (w{w})")

show(open(sys.argv[1], 'rb').read(), maxd=int(sys.argv[2]) if len(sys.argv) > 2 else 99)
