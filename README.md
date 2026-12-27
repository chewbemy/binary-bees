# Binary Bees

Fly 3D bees made of zeros and ones behind your notes, in front of a honeycomb of digits.

![Bees at full light behind the graph view](docs/graph.jpg)

Every bee is a real 3D model drawn only with the digits 0 and 1: furry thorax, black and yellow bands, compound eyes, pollen on the hind legs and wings that beat as they fly.

![Bees dimmed behind a note](docs/note.jpg)

## What it does

- Shows the bees behind notes, tables, the graph, canvas and empty tabs.
- Dims them behind text, so notes stay readable. In the graph, canvas and empty tabs they are at full light.
- Pauses when Obsidian is not the active window, and stays still if your system asks for reduced motion.
- Works with split panes. Sidebars are left as they are.

The bees show in dark mode only.

## Settings

- **Brightness behind notes**: lower values make text easier to read.
- **Number of bees**: from 1 to 9. Fewer bees use less power.

The command **Toggle the bees** turns them on and off. You can give it a hotkey.

## Install by hand

1. Download `main.js`, `manifest.json` and `styles.css` from the latest release.
2. Put them in `YourVault/.obsidian/plugins/binary-bees/`.
3. Restart Obsidian and turn on **Binary Bees** in **Settings → Community plugins**.

## Privacy

No network requests, no tracking, no account. The plugin does not read or change your notes. `main.js` is plain source code, not bundled or minified.

## Support

Binary Bees is free. If you like it, you can [buy me a coffee](https://buymeacoffee.com/soleardentt).

## License

MIT
