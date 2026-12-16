#!/bin/sh
# Third pass: loose name search (any node) for the last few unresolved stations -> osm-missing2.json
Q='[out:json][timeout:50];(node["name"~"Dilshad|Mayur Vihar|Jama Masjid|NHPC|Mewla|Durgabai|Deshmukh|Sector 50|Knowledge Park",i]["railway"](28.30,77.15,28.75,77.60);node["name"~"Dilshad|Mayur Vihar Ext|Jama Masjid|NHPC|Mewla|Durgabai|Deshmukh|Sector 50|Knowledge Park",i]["public_transport"](28.30,77.15,28.75,77.60););out body;'
for u in https://overpass-api.de/api/interpreter https://maps.mail.ru/osm/tools/overpass/api/interpreter https://overpass.kumi.systems/api/interpreter; do
  curl -s -m 70 -A station-coords-script --data-urlencode "data=$Q" "$u" -o osm-missing2.json
  head -c 1 osm-missing2.json | grep -q '{' && { echo ok $u; exit 0; }
  sleep 8
done
exit 1
