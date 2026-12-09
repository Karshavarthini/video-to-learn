---
name: frontend-visual-system
description: Use this skill whenever building, styling, or reviewing frontend UI — dashboards, tools, marketing pages, or app screens — and the task touches color, typography, spacing/alignment, or component styling (buttons, cards, tags, badges). Trigger on requests like "pick a color scheme", "add dark mode", "make this look more professional", "fix the spacing/alignment", "what font should I use", or any UI work where visual consistency matters, even if the user doesn't name these topics explicitly. Encodes a token-based design system (light/dark, primary/secondary color, type scale, layout/alignment rules) so output is consistent, accessible, and doesn't look templated or clumsy.
---

# Frontend Visual System

A compact, opinionated system for color, typography, and layout so UI work is consistent across sessions instead of reinvented — and improvised — every time. Treat this as the default design language for the project unless the user's brief overrides a specific part of it.

## 1. Color

### 1.1 Roles, not hex values
Never reach for a raw hex value ad hoc. Every color used in the UI maps to a **role**, and roles map to tokens (CSS custom properties) so light/dark mode is a single switch, not a search-and-replace.

| Role | Purpose | Rule of thumb |
|---|---|---|
| `background` | Page canvas | Never pure white/black |
| `surface` | Cards, panels, modals | One step lighter (light mode) / lighter than bg (dark mode) than background |
| `border` | Hairlines, dividers | Low contrast, barely visible until needed |
| `text-primary` | Headings, body copy | Near-black / near-white, never pure `#000`/`#FFF` |
| `text-secondary` | Metadata, captions, timestamps | Muted, ~60% the contrast of primary |
| `primary` | The ONE emphasized action per view | A single accent hue, used sparingly |
| `secondary` | Tags, chips, links, supporting UI | A second, distinct hue — not a shade of primary |
| `success` / `warning` / `danger` | Status only | Green / amber / red — reserved for semantic meaning, never decoration |

**Hard rule:** at most one `primary`-colored element per screen (one main call-to-action). Everything else that needs emphasis uses `secondary`, an outline, or plain text-weight — not more primary color. This single rule prevents 90% of "clumsy" UI.

### 1.2 Starter palette (soft, professional, works for tools/dashboards)

Light mode:
```
--bg:            #F7F8FA
--surface:       #FFFFFF
--border:        #E3E6EB
--text-primary:  #1C2430
--text-secondary:#5B6472
--primary:       #3457D5   /* indigo — trust, focus, tech */
--primary-hover: #2C48B0
--secondary:     #0EA5A4   /* teal — calm, distinct from primary */
--secondary-soft:#E3F6F5   /* background for chips/badges */
--success:       #2F9E44
--warning:       #D9822B
--danger:        #E5484D
```

Dark mode (same roles, re-tuned for contrast — never just invert the light values):
```
--bg:            #10141B
--surface:       #171C25
--border:        #262D3A
--text-primary:  #EDEFF3
--text-secondary:#97A1B0
--primary:       #6C8EFA   /* lightened so it still pops on dark */
--primary-hover: #8AA4FF
--secondary:     #2DD4BF
--secondary-soft:#17302D
--success:       #4CBB63
--warning:       #E4A853
--danger:        #F27272
```

Swap the hue pair (`primary`/`secondary`) per brand, but keep the *structure*: one saturated action color, one distinct supporting color, both desaturated enough to feel calm rather than loud. Avoid picking two colors that are near-neighbors on the color wheel (e.g. blue + purple) — they read as a mistake, not a system.

### 1.3 Dark mode rules
- Dark mode is not light mode inverted. Surfaces get *lighter* as they elevate (bg darkest, popovers lightest), same as light mode — don't flip that logic.
- Never hardcode a color in a component. Always reference the token so both modes update from one switch (a `data-theme` attribute or `prefers-color-scheme`).
- Saturated colors need to be lightened ~15–20% in dark mode to hold the same perceived intensity against a dark background.
- Test every text/background pairing for contrast in both modes — a color that passes WCAG AA on white can fail on your dark surface.

### 1.4 Where color is not allowed
- Don't color-code structural containers (e.g. don't give each panel of a multi-column layout its own background tint). Separate structure with borders and spacing, not hue.
- Don't use more than 2 accent hues (primary + secondary) plus the 3 semantic colors (success/warning/danger) anywhere in one product.
- Text on a colored background always uses the darkest (light mode) or lightest (dark mode) shade from that *same* color family — never plain black/white/gray on a tinted chip.

## 2. Typography

### 2.1 Type scale
Use one family for everything unless there's a strong editorial reason for two (e.g. a serif for long-form reading content vs. sans for UI chrome). A scale that reads cleanly at any density:

| Level | Size | Weight | Use |
|---|---|---|---|
| Display | 28–32px | 500 | Page-level headline, rare |
| H1 | 22–24px | 500 | Section headers |
| H2 | 18px | 500 | Card/panel titles |
| Body | 15–16px | 400 | Paragraphs, transcript text |
| Small | 13px | 400 | Metadata, timestamps, captions |
| Micro | 11–12px | 400/500 | Badges, tags — never smaller than 11px |

**Only two weights**, regular (400) and medium (500). Reaching for bold (600/700) or italic for emphasis is the most common "trying too hard" tell — use color, size, or spacing instead.

### 2.2 Rules
- Sentence case everywhere — headings, buttons, labels, tabs. Reserve Title Case for proper nouns only.
- Never use ALL CAPS for labels — it's the single most common generic-AI-UI tell.
- Line length under ~80 characters for body text; long-form/serif content can run slightly longer.
- Line-height 1.5–1.7 for body copy, tighter (1.2–1.3) for headings.
- Don't bold a single word inside a sentence or headline for "emphasis" — restructure the sentence instead.
- No decorative eyebrow labels ("OVERVIEW", "STEP ONE") above headings unless the content is genuinely a numbered sequence.

## 3. Layout & alignment

### 3.1 Pick one alignment per zone, deliberately
- **Left-aligned**: default for anything read top-to-bottom (transcripts, docs, lists, forms). Easiest to scan.
- **Center-aligned**: short, standalone content — empty states, a single headline+CTA hero, modals.
- **Justified/grid**: data-dense views — comparison tables, multi-column dashboards.
Never mix alignments within the same visual block (e.g. a card with a centered title and left-aligned body reads as unintentional, not designed).

### 3.2 Spacing system
Use a consistent spacing scale instead of arbitrary pixel values — 4/8/12/16/24/32/48px. Pick values from this list only.
- Padding inside a card: 16–20px.
- Gap between sibling cards/columns: 12–16px.
- Gap between unrelated sections: 32–48px (more than within a section — this is what creates visible grouping without needing borders).
- Icon-to-label gap: 6–8px.

### 3.3 Structural rules that prevent "clumsy"
- Borders are hairline (0.5–1px) and low-contrast (`border` token), not heavy 2px lines — heavy borders read as a wireframe, not a finished product.
- One border-radius scale: ~8px for controls (buttons, inputs, chips), ~12px for cards/panels. Don't mix radii sizes within the same component family.
- A multi-column layout (like a 3-panel workbench) should use *equal, consistent* internal padding across all columns — inconsistent padding between panels is the #1 thing that makes a layout feel unaligned even when the grid math is correct.
- Avoid a drop-shadow on every card — pick one elevation style (usually just a border) and reserve shadow for things that are genuinely floating (menus, modals, tooltips).
- Align to a grid: if one panel's content starts at 16px from its edge, every sibling panel's content starts at 16px from its edge too, even if their content differs in length.

## 4. Component patterns

- **Buttons**: One filled/`primary` button per view. All other buttons are outlined or ghost (transparent bg, border only, or no border with hover state). Label with a verb: "Import video", not "Submit" or "OK".
- **Tags/chips**: `secondary-soft` background + `secondary` text, small pill radius (10–12px), 11–12px text, never a border on top of the tint.
- **Status/semantic color**: only for real states (success/warning/danger) — a "processing" spinner or badge, an error banner. Never repurpose these hues for anything decorative.
- **Empty/error states**: plain text in `text-secondary`, no color unless it's a genuine error (then `danger`).

## 5. Quick self-check before shipping a screen
1. Is there more than one `primary`-colored element? → fix it.
2. Are there 3+ accent hues on screen? → cut to primary + secondary.
3. Any ALL CAPS labels or bold mid-sentence? → remove.
4. Do sibling panels/cards have matching internal padding? → align them.
5. Does every color pairing still read clearly in dark mode? → check contrast.
6. Is a border-radius or spacing value used that isn't from the scale above? → snap it to the scale.
