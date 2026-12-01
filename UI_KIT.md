# Football Dynasty UI Kit

The UI kit is an additive component showcase that preserves the game's existing Football Dynasty design system and its navy / teal / gold visual identity.

## Open the showcase

Run the app and open `/?ui-kit=1` (on GitHub Pages, append `?ui-kit=1` to the deployed game URL). The showcase is isolated from career state and simulation screens.

## Included patterns

- Design tokens, typography, spacing, palette
- Buttons, badges, disabled and focus states
- Stat cards, progress indicators, tabbed cards
- Player cards, player ratings and status
- Searchable/filterable squad table and competition table
- Fixture cards, scoreboard, event feed and selectable formations
- Form controls, modal confirmation, toast feedback
- Skeleton loading and empty states
- Responsive desktop/mobile layouts and reduced-motion support

## Architecture

This extends the existing `src/ds` design system. Existing `FD.*` components and game screens are not replaced. The showcase styles are namespaced under `.uk-app` to prevent unintended changes to the live game UI.

## Palette

Night navy `#0b1c31`, raised navy `#122d45`, tactics teal `#49ccbd`, crest gold `#d6b25e`. Teal is used for interactive emphasis and positive states; gold remains reserved for brand and achievement cues.
