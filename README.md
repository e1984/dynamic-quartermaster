# Dynamic Quartermaster

One-click town shops for [Owlbear Rodeo](https://www.owlbear.rodeo). The GM picks a merchant, haggles the prices and opens the stall; players browse, buy and share one party pack.

**New here?** Read the [GM guide](https://e1984.github.io/dynamic-quartermaster/guide.html): setup, running a shop, and fixing problems.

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

## Your own prices and items

The GM can import a CSV or text file under "Your own prices and items". Use **Download template** to get the current stall as a spreadsheet, edit it, and import it again.

```text
Name,Price (gp),Stock,Type,Rarity,Weight (lb),Description
Longsword,20,3
"Horse, riding","1,500 gp",unlimited
Moonpetal Tea,5,2,Potion,Uncommon,0.5,"Smells of rain. Drink it, and you regain 1d4 hit points."
```

- Columns can be in any order when there is a header row. Without one they are name, price, stock.
- A price without a coin is gold. A blank cell leaves that value alone.
- Lines such as `Longsword: 20 gp` work too.
- Names are matched to SRD items; punctuation and capitals don't matter.
- The GM is asked about every name the SRD doesn't have: a new homebrew item, a likely typo ("It's Warhammer"), or leave it out. Nothing new goes on sale without that.
- A homebrew item needs a price. Type, rarity, weight and description are optional, and fill in its details and item card. SRD items ignore those four columns.
- The prices are saved in the GM's browser and apply to every stall stocked from then on. Browsers can't watch a file, so import it again after editing.

Homebrew belongs to the stall it was added to. It stays through a restock, and waits in the GM's browser while another merchant is out. Importing it again updates it; blank cells leave things alone. Everyone in the room needs its details, so they are kept in the room's storage: homebrew gets 6 kB of the 16 kB that all extensions share, names stop at 48 characters and descriptions at 500. Its name on a card is plain text, as the script names are pictures made ahead of time by `npm run titles`.

## Artwork

`docs/artist-asset-list.md` is the brief. To add or replace pictures, unzip the package and run:

```bash
npm run art -- /path/to/quartermaster-assets
```

It checks sizes and transparency, converts the files into `public/assets`, and lists anything missing. Any picture can have extra versions, such as `portrait-stables-a.png`; they show up under **Customize look**, where the GM can also borrow pictures between merchants.

## Add a merchant

Open **Add a merchant** next to the merchant buttons, or go to <https://e1984.github.io/dynamic-quartermaster/new-merchant.html>. It has an art template to download, checks and crops the pictures, and publishes the merchant for everyone.

- Each merchant is one file in `merchants/`. The build unpacks it (`scripts/import-merchants.ts`), so it goes live about two minutes after it is saved. Reload the room to see it.
- The list of merchants, pictures and changes is `published.json`, which every page reads fresh when it opens (`src/boot.ts`, `src/published.ts`). It isn't built into the code, so publishing a merchant doesn't change the code.
- Browsers may reuse an old copy of a page for ten minutes. Publishing therefore keeps the code of earlier versions online for a week (`scripts/keep-old.mjs`), or those pages would be blank.
- Visitors can only save a merchant as a file. The owner opens the page once with `#owner` at the end (<https://e1984.github.io/dynamic-quartermaster/new-merchant.html#owner>), and that browser then shows publishing on this page and on Manage merchants. This only hides the form. What protects the repository is that GitHub refuses keys without write access.
- Publishing needs a GitHub key that can write to this repository. The key is sent only to GitHub and is kept in the browser only if "Remember it" is ticked. Without a key, save the file and upload it to `merchants/` by hand.
- Pictures are optional. A merchant borrows the built-in art for the goods it sells until it has its own: open it under **Start from**, add pictures and publish again.
- To delete a merchant for good, delete its file. To hide or rename it, see below.
- `npm run template` remakes the art template.

## Remove or rename merchants

Open **Manage** next to the merchant buttons, or go to <https://e1984.github.io/dynamic-quartermaster/manage-merchants.html>. It removes, puts back and renames shops and pictures for everyone, the built-in ones included, and sets how each merchant is cropped.

- Changes are saved in `merchants/catalog.json`, with the same kind of GitHub key, or as a file to upload by hand. No artwork is deleted (`src/catalog.ts`).
- A crop is a square inside the picture, stored as numbers (`src/crop.ts`). The picture itself stays whole, and clicking a merchant or stall in the shop shows all of it.
- A room using a removed picture gets that shop's next one. A removed shop that is already set up keeps running until the GM picks another.

## Merchant tokens

Dragging the merchant's picture from the shop onto the map places a round token, one square in size, with the shop's name as its Owlbear text. GMs can also click to place one. Players can do either if the room lets them create characters.

- The build makes a token from every merchant picture with its saved crop (`scripts/tokens.ts`), in `assets/token/`. A changed crop also reaches tokens already on maps, once browsers fetch the picture again.
- A merchant can have token pictures of its own, from the Add a merchant page or a zip. Those are used first, and the GM can switch under **Customize look**.
- A panel can't see a drop outside itself, so a see-through page covers the room during the drag and takes the drop (`place.html`, `src/place.ts`).

## Add artwork in bulk

Upload a zip of pictures to [`art/`](art/README.md). The build unpacks it (`scripts/import-zips.ts`).

## Animated artwork

Animated GIF and WebP files work on the Add a merchant page and in zips. Every picture keeps a still version. `scripts/moving.ts` adds a moving one in `assets/moving/`: animated WebP for the panel, GIF at 150 px per square for the map. Animations over 4 MB after converting stay still, as do item cards and tokens. People whose device asks for reduced motion see the still pictures in the panel.

## Item cards

A dropped card starts hidden on the map. The person who placed it, a GM, or a player allowed to update notes can show it from the party's pack. Players' requests go through the GM's browser, because Owlbear lets only GMs hide and show items (`src/obr/cards.ts`).

- **Names** are pictures, because Owlbear can't be relied on to draw a script font. `npm run titles` remakes them; it needs Playwright.
- **Long descriptions:** anything over 100 words uses the short version in `src/data/summaries.ts`. The shop's item details keep the full rules.
- **Quotes** come from `src/data/quotes.ts`, picked at random from the lines that suit the item, without repeating until they have all been used. One line is `quote|name|race and trade|age`.

## Security

- Only people with write access can change this repository. Others can only suggest changes.
- Keep `main` protected with a ruleset that blocks deletions and force pushes. Don't require pull requests: the "Add a merchant" page saves straight to `main`.
- The publishing workflow pins its actions to exact commits, and the job that builds has no right to publish.
- Published pages have a content security policy (in `vite.config.ts`). To call a new site, add it there.
- Never commit a key. Merchant files are checked before use, and bad ones are skipped.

## How it works

- **Room data:** Owlbear allows 16 kB per room across all extensions, so the room holds only item keys, stock, price changes, the pack and homebrew. Each browser loads item details from dnd5eapi.co and caches them for 30 days.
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

`node test/merchant-page.mjs` tests adding a merchant and `node test/manage-page.mjs` managing them, against a stand-in GitHub. Both build into `dist`, so run them one after the other.

## Credits

Includes material from the System Reference Documents 5.1 and 5.2 by Wizards of the Coast LLC, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/legalcode).
