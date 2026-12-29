# Add artwork in bulk

Put a zip file of pictures in this folder: **Add file → Upload files**, drop the zip, then **Commit changes**. About two minutes later they are choices under **Customize look** for everyone.

Name each picture for the merchant it belongs to, with the next free letter:

| Picture | Name | Size |
| --- | --- | --- |
| Merchant | `portrait-blacksmith-h.png` | 1024 × 1024 |
| Stall | `stall-front-blacksmith-h.png` | 1600 × 900 |
| Closed stall | `stall-front-closed-h.png` | 1600 × 900 |
| Stall on the map | `stall-map-blacksmith-h.png` | 900 × 600 (stables 1200 × 900), see-through background |
| Token | `token-blacksmith.png`, then `-a`, `-b` | 400 × 400, round, see-through outside |
| Item card | `item-card-h.png` | 750 × 1050, see-through corners |

Merchants: `blacksmith`, `apothecary`, `general-store`, `stables`, `arcane`. Letters run from `a` to `z`.

- Folders inside the zip don't matter. PNG, JPEG, WebP and GIF all work. Other sizes are cropped or shrunk to fit.
- **Animated GIF and WebP files move** in the shop and on the map. Item cards and tokens stay still.
  - Aim for 2 to 4 seconds that loop smoothly, at 800 × 450 for a stall, 512 × 512 for a merchant and 450 × 300 for a map stall (stables 600 × 450).
  - One that is still over 4 MB after converting is shown as a still picture instead.
  - On the map, animations have hard edges: soft shadows and glows turn solid or vanish.
  - The first frame is the thumbnail, and what people see if their device is set to reduce motion.
- Tokens are optional. Without one, the shop makes a token from the merchant's picture and its crop. A token picture with no see-through background is cut to a circle.
- A name that is already used **replaces** that picture.
- GitHub's upload page takes files up to 25 MB, so split a bigger batch into several zips.
- To take out or name a single picture, use [Manage merchants](https://e1984.github.io/dynamic-quartermaster/manage-merchants.html).
- Keep the zip here. Deleting it removes its pictures from the shop.
- Pictures that can't be used are skipped. The [Actions page](https://github.com/e1984/dynamic-quartermaster/actions) lists them under the latest run.

For a whole new merchant with its own name, use the [Add a merchant](https://e1984.github.io/dynamic-quartermaster/new-merchant.html) page instead.
