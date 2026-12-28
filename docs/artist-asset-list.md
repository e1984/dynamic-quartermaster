# Dynamic Quartermaster: Artist Asset List

Dynamic Quartermaster is a shop add-on for Owlbear Rodeo, a virtual tabletop for games like D&D. The game master opens a merchant's stall, and players browse and buy from it. Your art is what players see of that stall.

Each of the five shops needs three images:

1. **Stall front**: a wide picture of the stall, shown at the top of the shop window.
2. **Map stall**: the same stall seen from directly above, placed on the battle map.
3. **Portrait**: the merchant, shown in a small frame over the lower-left corner of the stall front.

There are also two shared images and one optional one. **Total: 17 required, 1 optional.**

## Please send the blacksmith set first

Send the three blacksmith images before painting the rest. We'll test them in the real shop window and on a real map, so any change to size or framing happens once and not five times.

## Rules for every file

| | |
| :--- | :--- |
| Format | PNG, 8-bit, sRGB. No need to compress or make web versions; we do that. |
| Size | Exactly the pixel size listed |
| Names | Exactly as listed: lowercase, hyphens, no spaces or version numbers |
| Text | No lettering, numbers, logos, signatures or watermarks. Shop signs should be blank or use a simple symbol. |
| Transparent files | Real transparency with clean edges: no white or dark halo, no painted checkerboard |
| Opaque files | Painted to all four edges: no border, rounded corners or vignette |
| Working files | Please keep your layered originals. We don't need them in the package. |

## Folder structure

Return one zip laid out like this:

```text
quartermaster-assets/
├── stall-front/
│   ├── stall-front-blacksmith.png
│   ├── stall-front-apothecary.png
│   ├── stall-front-general-store.png
│   ├── stall-front-stables.png
│   ├── stall-front-arcane.png
│   └── stall-front-closed.png
├── stall-map/
│   ├── stall-map-blacksmith.png
│   ├── stall-map-apothecary.png
│   ├── stall-map-general-store.png
│   ├── stall-map-stables.png
│   └── stall-map-arcane.png
├── portrait/
│   ├── portrait-blacksmith.png
│   ├── portrait-apothecary.png
│   ├── portrait-general-store.png
│   ├── portrait-stables.png
│   └── portrait-arcane.png
├── store/
│   └── store-banner.png
└── card/
    └── item-card.png            (optional)
```

## Size and transparency at a glance

| Files | Count | Pixels (W × H) | Background | Shown at |
| :--- | :---: | :--- | :--- | :--- |
| `stall-front-*` | 6 | 1600 × 900 | Opaque | About 420 × 236 |
| `stall-map-*`, except stables | 4 | 900 × 600 | **Transparent** | 3 × 2 map squares |
| `stall-map-stables` | 1 | 1200 × 900 | **Transparent** | 4 × 3 map squares |
| `portrait-*` | 5 | 1024 × 1024 | Opaque, `#1E1915` | About 96 × 96 |
| `store-banner` | 1 | 1920 × 1080 | Opaque | Store page, various sizes |
| `item-card` (optional) | 1 | 750 × 1050 | **Transparent** outside the card | A note on the map |

Most of these are seen small. Favor big, readable shapes over fine detail, and check each one at its "shown at" size.

## Overall style

Painterly fantasy editorial illustration with warm lantern light, a subtle parchment grain and clean silhouettes. It should feel warm, tactile and trustworthy, like a well-loved leather ledger on a tavern table. Never cluttered or sterile.

| Color | Hex | Use in the art |
| :--- | :--- | :--- |
| Espresso Ledger | `#1E1915` | Darkest areas, portrait backgrounds |
| Aged Walnut | `#2B231D` | Wood, deep midtones |
| Burnished Brass | `#D4A24C` | Main accent: metal, lantern glow |
| Wax Seal Crimson | `#A63A3A` | Small accents only |
| Apothecary Sage | `#4D8B66` | Apothecary accent, small touches elsewhere |
| Parchment Cream | `#F4EFE6` | Highlights, paper, cloth |

## 1. Stall fronts

**1600 × 900, opaque**

- Straight-on view at a customer's eye level, with the counter running across the lower part.
- **Leave the merchant out.** They appear separately in the portrait.
- Keep the **bottom-left** (about 30% of the width and 35% of the height) quiet, because the portrait covers it.
- Keep the **top-right** (about 40% of the width and 18% of the height) quiet, because the "Open for Business" badge sits there.
- Put the most recognizable goods in the center and center-right.
- Use the same camera height and stall proportions for all five, so they look like one market.

| File | What to show |
| :--- | :--- |
| `stall-front-blacksmith.png` | Heavy timber stall, racked swords and axes, a shield, a breastplate on a stand, an anvil, warm forge glow from below or behind |
| `stall-front-apothecary.png` | Shelves of glass vials glowing amber and sage, mortar and pestle, hanging bundles of dried lavender and sage |
| `stall-front-general-store.png` | Neat crates and barrels, coiled rope, lanterns, compasses, backpacks, brass scales, an open ledger |
| `stall-front-stables.png` | Open-sided timber stall, saddles on a rail, bridles and harness, hay bales, a cart wheel. A horse looking in from the back is welcome. |
| `stall-front-arcane.png` | Draped dark cloth, wands, orbs, crystals, scrolls, one or two gently glowing curios. Mysterious but still cozy, with brass still the main accent. |
| `stall-front-closed.png` | A generic market stall for any shop: shutters down, lantern dimmed, no goods visible. Players see it when the shop isn't open. |

## 2. Map stalls

**Transparent. 900 × 600, or 1200 × 900 for the stables.**

- Seen from **directly overhead**, like a battle map. No angled or isometric view, and no visible front wall.
- The **customer side faces the bottom** of the image.
- One map square is 300 × 300 pixels. A person fills about one square, so use that for scale.
- Let the awning cover only the back half, so the counter and goods stay visible at the front.
- Match the matching stall front: same awning color, wood and signature goods.
- Fill the canvas, leaving about 15 pixels clear on every side.
- **Don't paint any ground**, because the stall will sit on grass, cobbles, snow and so on. A soft shadow right against the stall is fine if it stays inside the canvas.
- Use soft, even light. It has to suit both day and night maps.
- No merchant or customers.

| File | Must be recognizable from above by |
| :--- | :--- |
| `stall-map-blacksmith.png` | Anvil, glowing forge, laid-out blades and a shield |
| `stall-map-apothecary.png` | Rows of colored vials, herb bundles, sage-green awning |
| `stall-map-general-store.png` | Crates, barrels, coiled rope, lantern |
| `stall-map-stables.png` | Hay, saddles on a rail, water trough, one empty animal stall |
| `stall-map-arcane.png` | Dark patterned cloth, glowing orb, scrolls, crystals |

## 3. Merchant portraits

**1024 × 1024, opaque, plain dark `#1E1915` background**

- Half-length, facing slightly toward the **right**, since the stall is on that side.
- Face large and clear, in the upper-middle, and easy to recognize at 96 pixels.
- Keep important details away from the corners, which get rounded off.

| File | Merchant |
| :--- | :--- |
| `portrait-blacksmith.png` | Friendly dwarven blacksmith in a leather apron, wiping soot from a brass-hilted hammer, warm forge glow from below |
| `portrait-apothecary.png` | Observant elven herbalist with spectacles on their nose, holding a small amber potion vial, dried lavender and sage behind them. Sage-green accents. |
| `portrait-general-store.png` | Cheerful human quartermaster with a quill behind one ear, holding a neat wooden crate of rope, lanterns and compasses |
| `portrait-stables.png` | A sturdy, good-humored halfling stablemaster with rolled sleeves and a bridle over one shoulder |
| `portrait-arcane.png` | A sly but welcoming gnome curio dealer with a brass monocle, lit by a small glowing orb |

## 4. Store banner

**`store-banner.png`, 1920 × 1080, opaque**

A cozy merchant's counter seen from slightly above: brass scales, rolled parchment, vials glowing amber and sage, and an open leather ledger beside a small pile of gold coins. Keep the main subject in the middle 70%, because it may be cropped.

## 5. Item card (optional)

**`item-card.png`, 750 × 1050, transparent outside the card**

A blank parchment card with a thin brass border, dropped on the map when someone buys an item. We print the item's name and stats on it in dark text, so keep the inside pale, even and empty. Keep decoration within 60 pixels of the edge. Without this image, the card will be a plain dark label.

## Not needed from you

The toolbar icon, fonts, buttons, badges and individual item pictures are already covered.

## Before you send the zip

- [ ] Names and folders match the list exactly
- [ ] Pixel sizes match exactly
- [ ] Map stalls and the item card are truly transparent, checked over both a light and a dark color
- [ ] No text or signatures anywhere
- [ ] Each image still reads at its "shown at" size
