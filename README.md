# Dynamic Quartermaster

One-click town shops for [Owlbear Rodeo](https://www.owlbear.rodeo). The GM picks a merchant, haggles the prices and opens the stall; players browse, buy and share one party pack.

## Run it

```bash
npm install
npm run dev
```

In Owlbear Rodeo, add a custom extension with the link `http://localhost:5173/manifest.json`, then enable it in a room.

## Publish it

1. In `public/manifest.json`, set your author name. In `src/state.ts`, change `com.yourstudio.quartermaster` to a name you own. Do this before anyone uses it: changing it later orphans saved shops.
2. Build. Set `BASE_PATH` if the site lives under a sub-path, as on GitHub Pages:

   ```bash
   BASE_PATH=/dynamic-quartermaster/ npm run build
   ```

3. Host the `dist` folder on any HTTPS static host that allows cross-origin requests. Stalls on maps load their picture from there, so keep the address stable.
4. Share the link to `manifest.json`.

## Add the artwork

`docs/artist-asset-list.md` is the brief. When a package arrives, unzip it and run:

```bash
npm run art -- /path/to/quartermaster-assets
```

It checks sizes and transparency, converts the files into `public/assets`, and lists anything missing. Rebuild afterwards. Missing art never breaks the extension. `item-card` is imported but not used yet: item cards are plain labels for now.

## How it works

- **Room data:** Owlbear allows 16 kB per room across all extensions, so the room holds only item keys, stock, price changes and the pack. Each browser loads item details from dnd5eapi.co and caches them for 30 days.
- **One writer:** every change is sent to the background page of one GM client, which applies them in order. A GM must be in the room for purchases to work, but doesn't need the window open.
- **Visibility:** a closed shop is hidden in the interface, not encrypted. A player with developer tools could read its item list.
- **Stables:** the 2024 data has no mounts or tack, so both rulesets sell the 2014 list, without ships.
- **Healing potions:** the 2024 data has no separate greater, superior or supreme potions, so the 2024 Apothecary sells the 2014 ones.
- **Prices:** the SRD data has no magic item prices. Defaults by rarity are in `src/pricing.ts`.

## Tests

```bash
npm test
```

The end-to-end test runs a GM and two players in a stand-in Owlbear room. It needs Playwright and a checkout of [5e-database](https://github.com/5e-bits/5e-database):

```bash
npm run build && SRD_DATA=/path/to/5e-database/src npm run test:e2e
```

## Credits

Includes material from the System Reference Documents 5.1 and 5.2 by Wizards of the Coast LLC, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/legalcode).
