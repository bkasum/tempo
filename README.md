# Tempo

**[tempo-rules.vercel.app](https://tempo-rules.vercel.app)**

Eight rules for interface motion. Each one has a live preview of the wrong way next to the right way, and a linter catches the mistakes a machine can see.

**Inspired by [Great Animations](https://emilkowal.ski/ui/great-animations) by [Emil Kowalski](https://emilkowal.ski).** The thinking behind these rules is his. Tempo is a shorter version in my own words, with my own values. For the full depth, use [his skills](https://github.com/emilkowalski/skills). He isn't involved in this project.

[![Two share menus paused at the same moment. The wrong one is barely visible, the right one is fully open.](docs/preview.png)](https://tempo-rules.vercel.app)

## The rules

1. **Skip what people do all day.** No motion on shortcuts or list navigation.
2. **Start fast.** Ease out, never ease in.
3. **Stay under 300ms.** Drawers and dialogs can take a little longer.
4. **Never appear from nothing.** Start at `scale(0.9)`, not `scale(0)`.
5. **Grow from the source.** A menu opens from its button.
6. **Let people change their mind.** Transitions can turn around halfway. Keyframes can't.
7. **Answer the press.** Buttons go to `scale(0.97)` in 120ms.
8. **Respect reduced motion.** Keep the fade, drop the movement.

## Use it

Copy [`tempo.css`](tempo.css) into your project. It has no dependencies.

```css
.menu {
  transition: transform var(--tempo-base) var(--tempo-out), opacity var(--tempo-fade) var(--tempo-out);
}
```

Check your code. This works on CSS, Tailwind, GSAP and Motion, in any framework.

```sh
npx github:bkasum/tempo src
```

| Check | Rejects |
| --- | --- |
| `ease-in` | `ease-in`, `power2.in`, and custom curves that start slow |
| `too-slow` | anything over 300ms, except loops |
| `from-zero` | `scale(0)` |
| `layout` | animated `width`, `height`, `top`, `left`, `margin`, `padding` |
| `transition-all` | `transition: all` |

For a deliberate exception, write `tempo-ignore: reason` in a comment on the line above.

**Using a coding agent?** Paste this:

> Read AGENTS.md in https://github.com/bkasum/tempo and follow it. Copy tempo.css into this project and import it, then run `npx github:bkasum/tempo src` and fix what it finds. Show me anything you want to leave as an exception.

## Run the page

```sh
npm run dev
```

Plain HTML, CSS and JavaScript. Nothing to install. `npm test` runs the linter tests.

## License

MIT. Made by [Ben Kasum](https://benkasum.info).
