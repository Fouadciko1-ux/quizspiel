# Prüft die Apple-Zugangsdaten aus den GitHub-Secrets und schreibt den Schlüssel sauber in eine Datei.
# Repariert, was beim Kopieren verloren geht (Zeilenumbrüche, Leerzeichen, BEGIN/END). Gibt nie Inhalte aus.
import base64, os, re, sys, textwrap
get = lambda k: os.environ.get(k, '').strip()
bad = []
if not re.fullmatch(r'[A-Z0-9]{10}', get('TEAM')): bad.append('APPLE_TEAM_ID: erwartet werden 10 Großbuchstaben und Ziffern')
if not re.fullmatch(r'[A-Z0-9]{10}', get('KEY_ID')): bad.append('ASC_KEY_ID: erwartet werden 10 Großbuchstaben und Ziffern')
if not re.fullmatch(r'[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}', get('ISSUER')): bad.append('ASC_ISSUER_ID: erwartet wird der lange Code mit vier Bindestrichen')
body = re.sub(r'-+\s*(BEGIN|END)[A-Z ]*-+', '', get('P8').replace('\\n', '\n'))
body = re.sub(r'\s', '', body)
try: raw = base64.b64decode(body, validate=True)
except ValueError: raw = b''
# PKCS#8 mit Kurve P-256: beginnt mit SEQUENCE und enthält deren Kennung
whole = len(raw) > 100 and raw[0] == 0x30 and len(raw) == (raw[1] + 2 if raw[1] < 128 else raw[2] + 3 if raw[1] == 0x81 else 0)
if not whole or bytes.fromhex('2a8648ce3d030107') not in raw:
    hint = 'leer' if not body else 'sieht nach einem Dateinamen oder einer Kennung aus' if len(body) < 60 else 'unvollständig oder verändert'
    bad.append(f'ASC_KEY_P8: kein gültiger Schlüssel ({hint}). Hinein gehört der ganze Text der .p8-Datei')
if bad:
    for b in bad: print('::error::' + b)
    sys.exit(1)
with open(sys.argv[1], 'w') as f: f.write('-----BEGIN PRIVATE KEY-----\n' + '\n'.join(textwrap.wrap(body, 64)) + '\n-----END PRIVATE KEY-----\n')
print('Apple-Zugangsdaten haben die richtige Form.')
