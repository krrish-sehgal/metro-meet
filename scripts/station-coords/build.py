#!/usr/bin/env python3
"""Match stations.json names to OSM nodes (osm-raw.json, from fetch.sh) -> src/content/station-coords.json.
Optional overrides.json: {"<line>|<station>": [lat,lng]} for manual / Nominatim fills."""
import json, re, math, os, sys
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(H, '../..')
st = json.load(open(f'{R}/src/content/stations.json'))['stations']
els = json.load(open(f'{H}/osm-raw.json'))['elements']
if os.path.exists(f'{H}/osm-missing.json'):  # second pass (stops / other tagging); skip Indian Railways
    els += [e for e in json.load(open(f'{H}/osm-missing.json'))['elements'] if 'name' in e['tags'] and e['tags'].get('network') not in ('IR','Indian Railways') and e['tags'].get('railway') != 'technical_station']
ov = json.load(open(f'{H}/overrides.json')) if os.path.exists(f'{H}/overrides.json') else {}
def norm(s):
    s = s.lower(); s = re.sub(r'\(.*?\)', ' ', s)
    s = s.replace('&', ' '); s = re.sub(r'[^a-z0-9]+', ' ', s)
    for a, b in [('quila','qila'),('bazaar','bazar'),('barakhambha','barakhamba'),('vishwa vidyalaya','vishwavidyalaya'),('peera garhi','peeragarhi'),('dashrath puri','dashrathpuri'),('govind puri','govindpuri'),('a i i m s','aiims'),('m g road','mg road'),('badhkal','badkal'),('pul bangash','pulbangash'),('delhi cantt','delhi cantt'),('mayur vihar i','mayur vihar i'),('noida golf course','golf course')]:
        s = s.replace(a, b)
    return ' '.join(s.split())
ALIAS = {  # stations.json name -> OSM name (normalised comparison), by judgment
 'Shaheed Sthal (New Bus Adda)':'Shaheed Sthal','Major Mohit Sharma Rajendra Nagar':'Rajendra Nagar',
 'Dr. Baba Saheb Ambedkar Hospital':'Rohini West','Rohini':'Rohini East','Punjabi Bagh East':'Punjabi Bagh','Dwarka-Kakrola':'Dwarka - Kakrola',
 'Dilli Haat - INA':'Dilli Haat - INA','GTB':'GTB Nagar','Guru Tegh Bahadur Nagar':'GTB Nagar',
 'Seva Teerth':'Seva Teerth','Lok Kalyan Marg':'Lok Kalyan Marg','AIIMS':'A.I.I.M.S.','IIT':'IIT Delhi',
 'MG Road':'M G Road','Maharaja Surajmal Stadium':'Surajmal Stadium','Dashrathpuri':'Dashrath Puri',
 'Terminal 1-IGI Airport':'Terminal 1 IGI Airport','Mayur Vihar-I':'Mayur Vihar - I','Mayur Vihar Extension':'Mayur Vihar Extension',
 'Trilokpuri - Sanjay Lake':'Trilokpuri Sanjay Lake','East Vinod Nagar - Mayur Vihar II':'East Vinod Nagar - Mayur Vihar - II',
 'Maujpur - Babarpur':'Maujpur-Babarpur','Noida Sector 52':'Noida Sector 52','Depot':'Depot Station','Noida Sector 51':'Noida Sector 51',
 'Sant Surdas - Sihi':'Sant Surdas (Sihi)','Badarpur Border':'Badarpur','Tughlakabad Station':'Tughlakabad','Govindpuri':'Govind Puri','Vishwavidyalaya':'Vishwa Vidyalaya','Chawri Bazar':'Chawri Bazaar','Lal Qila':'Lal Quila',
 'Delhi Cantt.':'Delhi Cantt','Peeragarhi':'Peera Garhi','Badkal Mor':'Badhkal Mor','Pulbangash':'Pul Bangash','Barakhamba Road':'Barakhambha Road',
 'Ghitorni':'Ghitorni','Golf Course':'Noida Golf Course','Sector 28':'Sector 28',
}
LNAME = {'red':'red','yellow':'yellow','blue':'blue','green':'green','violet':'violet','pink':'pink','magenta':'magenta','grey':'grey','aqua':'aqua'}
if os.path.exists(f'{H}/osm-missing2.json'):  # third pass, loose name search; keep only real station/stop nodes
    els += [e for e in json.load(open(f'{H}/osm-missing2.json'))['elements'] if e['tags'].get('railway') in ('stop','station') or e['tags'].get('network') == 'Noida Metro']
idx = {}
for e in els:
    n = e['tags'].get('name', '')
    m = re.search(r'\((\w+) Line\)', n)
    idx.setdefault(norm(n), []).append((m.group(1).lower() if m else None, e['lat'], e['lon']))
def find(line, name):
    for cand in [ALIAS.get(name, name), name]:
        c = idx.get(norm(cand))
        if c:
            same = [x for x in c if x[0] == line] or [x for x in c if x[0] is None] or c
            return same[0][1], same[0][2], cand
    return None
def hav(a, b):
    p = math.pi / 180; dl = (b[1]-a[1])*p; dp = (b[0]-a[0])*p
    h = math.sin(dp/2)**2 + math.cos(a[0]*p)*math.cos(b[0]*p)*math.sin(dl/2)**2
    return 12742 * math.asin(math.sqrt(h))
out = {}; miss = []; alias_used = []
for line, names in st.items():
    arr = []
    for n in names:
        k = f'{line}|{n}'
        if k in ov: arr.append(ov[k]); continue
        r = find(line, n)
        if r:
            arr.append([round(r[0], 6), round(r[1], 6)])
            if norm(r[2]) != norm(n): alias_used.append(f'{line}: {n} -> {r[2]}')
        else: arr.append(None); miss.append(k)
    out[line] = arr
json.dump(out, open(f'{R}/src/content/station-coords.json', 'w'), separators=(',', ':'))
print('MISSING', miss); print('ALIASED'); [print(' ', a) for a in alias_used]
bb = (28.2, 76.7, 29.0, 77.7)
for line, arr in out.items():
    print(line, sum(1 for c in arr if c), '/', len(arr))
    for i in range(len(arr)):
        c = arr[i]
        if c and not (bb[0] <= c[0] <= bb[2] and bb[1] <= c[1] <= bb[3]): print('  OUT OF BBOX', st[line][i])
        if i and c and arr[i-1]:
            d = hav(arr[i-1], c)
            if d < 0.5 or d > 3: print(f'  gap {st[line][i-1]} -> {st[line][i]}: {d:.2f} km')
