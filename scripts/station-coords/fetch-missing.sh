#!/bin/sh
# Second Overpass pass: ALL railway/public_transport station nodes in small boxes (south Delhi/Faridabad, Noida/Gr Noida, Delhi core) -> osm-missing.json
Q='[out:json][timeout:50];(node["railway"~"station|stop|halt"](28.30,77.20,28.58,77.42);node["railway"~"station|stop|halt"](28.38,77.30,28.62,77.60);node["public_transport"="station"](28.30,77.20,28.62,77.60);node["railway"~"station"](28.55,77.18,28.72,77.33););out body;'
for u in https://overpass-api.de/api/interpreter https://overpass.kumi.systems/api/interpreter https://maps.mail.ru/osm/tools/overpass/api/interpreter https://overpass.private.coffee/api/interpreter; do
  curl -s -m 70 -A station-coords-script --data-urlencode "data=$Q" "$u" -o osm-missing.json
  head -c 1 osm-missing.json | grep -q '{' && { echo ok $u; exit 0; }
  sleep 8
done
exit 1
