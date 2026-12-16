#!/bin/sh
# Fetch Delhi NCR metro station nodes from OSM Overpass into osm-raw.json
Q='[out:json][timeout:50];(node["station"="subway"](28.2,76.7,29.0,77.7);node["railway"="station"]["subway"="yes"](28.2,76.7,29.0,77.7);node["railway"="station"]["network"~"Metro"](28.2,76.7,29.0,77.7););out body;'
for u in https://overpass.kumi.systems/api/interpreter https://overpass-api.de/api/interpreter https://maps.mail.ru/osm/tools/overpass/api/interpreter; do
  curl -s -m 70 -A station-coords-script --data-urlencode "data=$Q" "$u" -o osm-raw.json
  if head -c 1 osm-raw.json | grep -q '{'; then echo ok $u; exit 0; fi
  sleep 5
done
exit 1
