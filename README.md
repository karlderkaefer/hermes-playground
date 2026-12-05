# hermes-playground

## Emberfen Keep

Build up a frontier keep and defend it against four waves of Mirelings. The game uses plain HTML, CSS and JavaScript and runs entirely in the browser.

### Play locally

From the repository root, run `python3 -m http.server 8000 --bind 127.0.0.1 --directory docs`, then open <http://127.0.0.1:8000/>. Choose a building and place it on the grid, then call each wave when ready. With a keyboard, Tab to the grid, use the arrow keys to select a tile, and press Enter or Space to build.

Run the deterministic gameplay tests from the repository root with Node.js 20 or newer.

```sh
node --test tests/game.test.cjs
```

### Deploy to GitHub Pages

After the game is on the branch you want to publish, open the repository's **Settings → Pages**. Under **Build and deployment**, choose **Deploy from a branch**, select that branch and the **/docs** folder, and save. Once the Pages build completes, open <https://karlderkaefer.github.io/hermes-playground/>.
