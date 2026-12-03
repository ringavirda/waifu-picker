# @waifu-picker/tokens

Colors (the app palette, elements, ranks) and spacing as TypeScript, and `dist/theme.css`, the
Tailwind theme built from them: the dark colors in `@theme`, the light ones in a `.light` rule
that applies once `<html>` has that class. Import the css as `@waifu-picker/tokens/theme.css`.

`src` is flat; the test is in `test`.

    pnpm --filter @waifu-picker/tokens build
