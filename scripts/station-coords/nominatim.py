#!/usr/bin/env python3
"""Fill stations missing from the Overpass data via Nominatim (1 req/s) -> overrides.json."""
import json, os, subprocess, sys, time, urllib.parse
H = os.path.dirname(os.path.abspath(__file__))
todo = json.loads(sys.argv[1])  # {"line|name": "search text"}
ov = json.load(open(f'{H}/overrides.json')) if os.path.exists(f'{H}/overrides.json') else {}
for k, q in todo.items():
    u = 'https://nominatim.openstreetmap.org/search?format=json&limit=3&viewbox=76.7,29.0,77.7,28.2&bounded=1&q=' + urllib.parse.quote(q)
    r = json.loads(subprocess.run(['curl','-s','-m','30','-A','station-coords-script',u],capture_output=True,text=True).stdout or '[]')
    print(k, [(x['display_name'][:60], x['lat'], x['lon']) for x in r])
    if r: ov[k] = [round(float(r[0]['lat']), 6), round(float(r[0]['lon']), 6)]
    time.sleep(1.2)
json.dump(ov, open(f'{H}/overrides.json', 'w'), indent=1)
