# Design tokens

Defined in `frontend/styles/app.css` as Tailwind theme variables and used through utility classes such as `bg-navy` or `text-muted`.

## Semantic colours

These follow the colour scheme of the operating system.

| Token | Use | Light | Dark |
|---|---|---|---|
| `ground` | page background | `ivory` | `deepsea` |
| `surface` | cards | `#ffffff` | `slate` |
| `ink` | text | `navy` | `ivory` |
| `muted` | secondary text | `fjord` | `#b3bccb` |
| `line` | borders | `mist` | `#2c3b57` |

## Brand colours

| Token | Value | Use |
|---|---|---|
| `navy` | `#101b2e` | icon, text, primary surfaces |
| `ivory` | `#f3f0e8` | light ground |
| `glacier` | `#2a9d8f` | accent, actions, gains |
| `glacier-deep` | `#1f7d72` | accent for text on light tints |
| `fjord` | `#3e4a5e` | secondary text, icons |
| `mist` | `#d9d4c7` | lines, borders |
| `ice` | `#dcefec` | highlights, chips |
| `deepsea` | `#0b1424` | dark ground |
| `slate` | `#1a2740` | dark cards and surfaces |
| `amber` | `#c8862b` | expenses |
| `amber-tint` | `#f4e6cf` | light amber background |
| `amber-deep` | `#8a5a15` | amber for text |
| `coral` | `#c9573f` | errors, warnings |

## Amounts

`amountTone()` and `toneClass` in `frontend/lib/money.ts` map an amount to a colour. Gains are `glacier`, losses `amber`, zero is `muted`. Red and green are never used to tell them apart.

## Other tokens

| Token | Value |
|---|---|
| `font-sans` | Schibsted Grotesk, served from the app itself |
| `rounded-card` | `1.25rem` |
| `shadow-card` | soft two-layer shadow |

## Brand assets

Logos are in `frontend/public/brand/` as SVG. `components/BrandLogo.vue` shows the horizontal lockup and switches to the inverse version in dark mode.
