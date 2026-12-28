# Dynamic Quartermaster

One-click town shops for [Owlbear Rodeo](https://www.owlbear.rodeo). The GM picks a merchant, haggles the prices and opens the stall; players browse, buy and share one party pack.

## Run it

```bash
npm install
npm run dev
```

In Owlbear Rodeo, add a custom extension with the link `http://localhost:5173/manifest.json`, then enable it in a room.

## Publish it

Every push to `main` is tested, built and published to GitHub Pages by `.github/workflows/publish.yml`. Turn it on once under Settings → Pages → Source: **GitHub Actions**. Until then the workflow skips itself.

The link to add in Owlbear Rodeo is:

```text
https://e1984.github.io/dynamic-quartermaster/manifest.json
```

Stalls on maps load their picture from this address, so renaming the repository breaks stalls already placed. Don't change the `io.github.e1984.quartermaster` ID in `src/state.ts` either: saved shops are stored under it.

To host it elsewhere, run `npm run build` and upload `dist` to any HTTPS static host that allows cross-origin requests. Set `BASE_PATH` (for example `/shop/`) if it sits under a sub-path.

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
