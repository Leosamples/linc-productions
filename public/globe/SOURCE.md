# Globe texture sources (NASA, public domain)

NASA imagery is generally not subject to copyright in the United States (NASA
Media Usage Guidelines). Credit: NASA Earth Observatory / NASA GIBS. Do not imply
NASA endorsement. Downloaded December 12, 2026.

- earth-night-4096.jpg, earth-night-2048.jpg: resized from
  dnb_land_ocean_ice.2012.13500x6750.jpg and .3600x1800.jpg, NASA Earth
  Observatory "Earth at Night" (Suomi NPP VIIRS Day/Night Band), record 79765,
  assets.science.nasa.gov.
- earth-day-2048.jpg, earth-day-1024.jpg: NASA GIBS WMS (gibs.earthdata.nasa.gov),
  layer BlueMarble_NextGeneration, EPSG:4326, resized.
- earth-clouds-2048.jpg, earth-clouds-1024.jpg: derived. NASA GIBS layer
  VIIRS_SNPP_CorrectedReflectance_TrueColor for 2024-06-15, converted to grey,
  minus the Blue Marble base, with a tone curve, giving a cloud mask. The far
  southern band is empty (polar night on that date).
- horizon-desktop.jpg, horizon-mobile.jpg: renders of the site's own Three.js
  scene built from the textures above (no other imagery).

The AI-generated horizon images in public/placeholders were composition
references only and are not used in the scene or the fallbacks.
