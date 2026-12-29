# Tempo

Eight rules for interface motion. Follow them whenever you write or change an animation.

1. **Skip what people do all day.** No motion on keyboard shortcuts, list navigation or anything used a hundred times a day.
2. **Start fast.** Use `var(--tempo-out)` for anything arriving or leaving, `var(--tempo-in-out)` for anything moving across the screen. Never `ease-in`.
3. **Stay under 300ms.** `--tempo-press` for buttons, `--tempo-quick` for tooltips, `--tempo-base` for menus. Only drawers and dialogs get `--tempo-drawer`.
4. **Never appear from nothing.** Start at `scale(var(--tempo-from))` with opacity 0, not `scale(0)`.
5. **Grow from the source.** Set `transform-origin` to the side of the button that opened it. Dialogs stay centered.
6. **Let people change their mind.** Use transitions, not keyframes, for anything that can be opened and closed.
7. **Answer the press.** Buttons go to `scale(var(--tempo-down))` on `:active`, along with a color change.
8. **Respect reduced motion.** Keep fades, drop movement. The tokens do this if you use `--tempo-fade` for opacity and the others for transforms.

Animate `transform` and `opacity`, not layout properties. Never `transition: all`. Use the tokens in `tempo.css` instead of raw values.

Before finishing, run `npx github:bkasum/tempo src` and fix what it finds. It checks rules 2, 3 and 4, plus animated layout and `transition: all`. Check the rest yourself. For a deliberate exception, put `tempo-ignore: reason` in a comment on the line above.
