import sys, struct, os
d = open(sys.argv[1], 'rb').read()
out = sys.argv[2]
i = 0
while True:
    i = d.find(b'PK\x03\x04', i)
    if i < 0: break
    ver, flag, meth, mt, md, crc, csz, usz, nl, el = struct.unpack('<HHHHHIIIHH', d[i+4:i+30])
    name = d[i+30:i+30+nl].decode('utf-8', 'replace')
    extra = d[i+30+nl:i+30+nl+el]
    # zip64 extra
    j = 0
    while j + 4 <= len(extra):
        hid, hsz = struct.unpack('<HH', extra[j:j+4])
        if hid == 1 and hsz >= 16:
            usz, csz = struct.unpack('<QQ', extra[j+4:j+20])
        j += 4 + hsz
    start = i + 30 + nl + el
    print(f'{i:8d} ver={ver} flag={flag:#x} meth={meth} crc={crc:#010x} csz={csz} usz={usz} extra={extra.hex()[:60]} {name}')
    if meth == 0 and csz:
        p = os.path.join(out, name); os.makedirs(os.path.dirname(p) or out, exist_ok=True)
        open(p, 'wb').write(d[start:start+csz])
    i = start + max(csz, 0)
# central dir + eocd summary
k = d.find(b'PK\x01\x02'); print('central at', k)
e = d.rfind(b'PK\x05\x06'); print('eocd at', e, d[e:e+22].hex())
z = d.rfind(b'PK\x06\x06'); print('zip64 eocd at', z, d[z:z+56].hex() if z >= 0 else '')
l = d.rfind(b'PK\x06\x07'); print('zip64 locator at', l, d[l:l+20].hex() if l >= 0 else '')
c = k
while 0 <= c < len(d) and d[c:c+4] == b'PK\x01\x02':
    vm, vn, fl, me, t, dt, crc, cs, us, nl, el, cl, dn, ia, ea, off = struct.unpack('<HHHHHHIIIHHHHHII', d[c+4:c+46])
    nm = d[c+46:c+46+nl].decode()
    ex = d[c+46+nl:c+46+nl+el]
    print(' CD', hex(vm), vn, hex(fl), me, cs, us, off, ex.hex()[:80], nm)
    c += 46 + nl + el + cl
