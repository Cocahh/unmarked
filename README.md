# Unmarked

A spoiler-free companion map for hidden side content in Leonida. Open it on your phone, tap Share, then Add to Home Screen.

Map based on the GTA VI Community Map by Yanis and contributors ([gtadb.org](https://gtadb.org)), CC BY 4.0, recolored. Fan project, not affiliated with Rockstar Games.

## Map

The map is drawn on the phone from vector shapes, so it stays sharp at every zoom.

- `mapsrc/map.svg.gz`: the recolored community map.
- `python3 build_map.py mapsrc/map.svg.gz map/leonida.bin`: packs it into one 2.4 MB file. After a rebuild, raise `leonida.bin?v=` in `map/layer.js` and `sw.js`, and `unmarked-map-` in `sw.js`.
- `map/worker.js` and `map/render.js` draw the tiles, and `map/layer.js` puts them on the Leaflet map.
- `tiles/`: the earlier image tiles. The app falls back to them if vector drawing is unsupported or fails, and for a week after it runs slowly or the page dies twice in a row. Add `?map=images` to the address to see them.
- The version before this change is the git tag `raster-map-v15`.
