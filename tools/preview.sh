#!/bin/bash
# Bygger en enda HTML-fil att visa upp appen med. Den riktiga appen använder inte den här filen.
set -e; OUT=${1:-/tmp/preview/index.html}; mkdir -p "$(dirname "$OUT")"
npx --yes esbuild@0.25.0 js/app.js --bundle --format=esm --target=es2022 --charset=utf8 --outfile=/tmp/preview-bundle.js --log-level=error
python3 - "$OUT" <<'P'
import base64,sys
font=base64.b64encode(open('fonts/lexend.woff2','rb').read()).decode()
css=open('styles.css').read().replace('fonts/lexend.woff2','data:font/woff2;base64,'+font)
js=open('/tmp/preview-bundle.js').read(); assert '</script' not in js
open(sys.argv[1],'w').write(f'''<!DOCTYPE html>
<html lang="sv"><head><meta charset="utf-8"><title>Huvudräkning</title>
<meta name="claude:search" content="Träningsapp för huvudräkning inför högskoleprovet. Eleven räknar plus, minus, gånger, delat och räkneordning på en egen knappsats, får rättning direkt och ser träffsäkerhet och tid. Blå, vit och ritad som en svarsblankett.">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<style>{css}</style></head><body><div id="app"></div>
<script>globalThis.HUVUDRAKNING_PREVIEW=true</script><script type="module">{js}</script></body></html>''')
P
