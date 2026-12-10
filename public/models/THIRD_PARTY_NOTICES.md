# Third-party 3D assets

## athlete.glb

- **Source:** "Universal Base Characters" (Standard, free) by Quaternius — https://quaternius.com/packs/universalbasecharacters.html · https://quaternius.itch.io/universal-base-characters
- **File used:** `Base Characters/Godot - UE/Superhero_Male_FullBody.gltf` (+ `.bin`, body / hair / eye textures)
- **License:** CC0 1.0 Universal (public domain) — https://creativecommons.org/publicdomain/zero/1.0/ — as stated in the pack's `License_Standard.txt`. No attribution required; recorded here for provenance.
- **Changes:** missing hair/eye normal-map references removed; textures resized (body 2048 → 1024, hair 2048 → 512) and re-encoded as WebP (`EXT_texture_webp`); packed into a single binary glTF. Clothing (tank top, shorts, socks, shoes) is painted at runtime in `src/components/three/Athlete.tsx`.
