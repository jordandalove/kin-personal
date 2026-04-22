# Kin — Brand Reference

**Kin** is a family budgeting app. Warm, handmade, homey — deliberately not cold fintech.

**Tagline:** _Money, made for your people._

## Palette

| Name | Hex | Tailwind token | Used for |
|---|---|---|---|
| Terracotta | `#C85A3C` | `bg-terracotta` / `text-terracotta` | Primary accent, CTAs |
| Clay | `#E8A07A` | `bg-clay` | Secondary accent, hovers |
| Sage | `#8BA583` | `bg-sage` | Income / positive values |
| Moss | `#556B48` | `bg-moss` | Deeper sage, active states |
| Butter | `#F5E6C8` | `bg-butter` | Warm surfaces (cards) |
| Cream | `#FBF4E8` | `bg-cream` | Default page background |
| Warm | `#F7EBD9` | `bg-warm` | Alternate surface |
| Ink | `#2A1F18` | `text-ink` / `bg-ink` | Text, borders, dark mode |

## Typography

- **Fraunces** — display/headings. Serif with soft curves. Weights 400/500/600/700 + italic. Uses the `opsz` variable axis for optical sizing at larger display sizes.
- **Nunito** — body & UI. Rounded sans-serif. Weights 400/500/600/700/800.

Both loaded from Google Fonts via `next/font/google` in [src/app/layout.tsx](../src/app/layout.tsx).

Tailwind tokens:
- `font-display` → Fraunces
- `font-sans` → Nunito (default)

## Logo

Three overlapping circles — terracotta, sage, butter — inside a larger ink outline circle. The concept: "a family gathered around the same table." The outer ring represents the shared budget holding everyone together.

Component: [src/components/kin-logo.tsx](../src/components/kin-logo.tsx). Use:

```tsx
<KinLogo />              // wordmark + icon
<KinLogo variant="icon" />  // icon only
```

## Vibe checklist

When building UI, ask:
- Does this feel like sunset through a kitchen window, or like a bank app?
- Am I reaching for `zinc-*` when I should reach for `cream`/`butter`/`ink`?
- Are numbers using Fraunces (they should, for warmth)?
- Does this feel handmade, or designed-by-committee?

Kin should feel human. If something feels sterile, pull more warm tones in.
