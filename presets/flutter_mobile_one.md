# KejarASN Flutter — DESIGN.md

> Design direction: clean, approachable Indonesian exam-preparation app, inspired by the uploaded Ruangguru-style reference. This document defines a visual system for KejarASN; it does not authorize changing business logic or existing flows.

## 1. Design principles

- **Friendly, focused, trustworthy:** visually approachable without childish decoration.
- **Content first:** questions, explanations, study materials, and progress are the primary focus.
- **Consistent:** shared spacing, typography, components, and interaction states across screens.
- **Light and dark mode:** both modes are first-class, not an afterthought.
- **Mobile-first:** support small phones through larger phones and tablets; respect safe areas.
- **Quiet gamification:** use XP, levels, streaks, and league visuals sparingly to motivate rather than overwhelm.

## 2. Visual direction

Use the uploaded reference as a directional guide:
- A pale, airy light surface and a deep green-blue dark surface.
- Turquoise/teal as the main brand accent.
- Warm orange for primary actions, selected navigation, and emphasis.
- Rounded but restrained cards, thin borders, subtle shadows, and compact icon-led content.
- A clear top profile/progress area, subject shortcuts, and bottom navigation.
- Decorative geometry, confetti, and illustration should be minimal and never interfere with content.

Do not reproduce another brand's logo, trademark, exact assets, or proprietary illustrations.

## 3. Color tokens

Approximate palette based on the reference. Validate contrast in implementation.

### Brand
| Token | Hex | Usage |
|---|---|---|
| Brand Teal | `#26B8B5` | Main brand, progress, selected accents |
| Teal Deep | `#087E83` | Teal emphasis, dark-mode accent |
| Teal Soft | `#DDF7F5` | Soft highlight surfaces |
| Orange | `#FF8248` | CTA, active nav, emphasis |
| Orange Soft | `#FFF0E7` | Warm highlight surface |
| Gold | `#E6B33D` | XP, badge, reward emphasis |

### Light mode
| Token | Hex | Usage |
|---|---|---|
| Background | `#F7FAFC` | App background |
| Surface | `#FFFFFF` | Cards, dialogs, sheets |
| Surface Secondary | `#EFF7F8` | Secondary panels |
| Text Primary | `#24323A` | Main text |
| Text Secondary | `#73818A` | Supporting text |
| Border | `#DFE8EC` | Dividers, outlined cards |
| Success | `#21966D` | Positive states |
| Warning | `#E6A23C` | Warnings |
| Error | `#D84F55` | Errors |

### Dark mode
| Token | Hex | Usage |
|---|---|---|
| Background | `#071C1B` | App background |
| Surface | `#102A29` | Main cards |
| Surface Secondary | `#1B3938` | Secondary panels |
| Surface Elevated | `#244342` | Elevated surfaces |
| Text Primary | `#EAF4F3` | Main text |
| Text Secondary | `#A2B9B7` | Supporting text |
| Border | `#31504F` | Dividers, outlined cards |
| Teal Accent | `#36C4C0` | Interactive highlights |
| Orange Accent | `#FF8248` | Primary actions and active state |
| Success | `#43B98A` | Positive states |
| Warning | `#E8B454` | Warnings |
| Error | `#F07878` | Errors |

### Color rules
- Never use orange for large backgrounds; reserve it for focal elements.
- Teal is the principal brand color, while orange is the accent/action color.
- Do not use pure black (`#000000`) for dark backgrounds or pure white as the only surface.
- Ensure text and icons have sufficient contrast; don't rely on color alone to communicate status.
- Keep status colors consistent across the app.

## 4. Typography

Preferred font: **Inter**. If unavailable, use a clean system sans-serif.

| Style | Suggested size | Weight | Usage |
|---|---:|---|---|
| Display / score | 28–32 sp | Bold | CAT result, prominent score |
| Page title | 22–24 sp | Semibold | Screen heading |
| Section title | 17–20 sp | Semibold | Section headers |
| Card title | 15–16 sp | Semibold | Card title |
| Body | 14–16 sp | Regular | Content and instructions |
| Supporting | 12–14 sp | Regular | Captions, metadata |
| Button | 14–16 sp | Semibold | CTA text |

- Use a consistent text scale; avoid arbitrary per-screen font sizes.
- For CAT and reading content, support user text scaling and comfortable line-height.
- Avoid long blocks of uppercase text.

## 5. Layout, spacing and shape

Use an 8-point spacing rhythm, with 4-point increments where needed.

| Token | Value |
|---|---:|
| `space-1` | 4 dp |
| `space-2` | 8 dp |
| `space-3` | 12 dp |
| `space-4` | 16 dp |
| `space-5` | 20 dp |
| `space-6` | 24 dp |
| `space-8` | 32 dp |
| `space-10` | 40 dp |

- Screen horizontal padding: typically 16–20 dp.
- Between major sections: 24–32 dp.
- Card internal padding: 16 dp, or 12 dp for compact cards.
- Corner radius: 12 dp for standard cards, 16 dp for prominent panels, 8 dp for compact controls.
- Buttons and fields should have a minimum 48 dp interaction height.
- Use subtle elevation only when it helps establish hierarchy. Prefer borders to heavy shadows.

## 6. Components

### App bar / header
- Respect the device safe area.
- Screen title and actions must have a clear hierarchy.
- Avoid oversized app bars on information-dense screens.
- Header profile area may include avatar, name, XP, level, and progress—but keep it compact.

### Cards
- Use a consistent surface, border, radius, and padding.
- Cards should represent a meaningful grouping, not be used as decoration around every element.
- Use a compact title, short description, and clear affordance when navigable.
- Avoid nested cards where possible.

### Buttons
- **Primary:** orange fill, readable label, clear action.
- **Secondary:** surface/background with border and strong text.
- **Tertiary:** text or icon action for low-emphasis controls.
- Disabled state must remain legible and visibly inactive.
- Avoid excessive pill-shaped buttons; use rounded rectangles with consistent corner radius.

### Inputs and search
- 48–56 dp minimum height.
- Clearly visible label, hint, focus, error, and disabled states.
- Search may use a soft tinted surface and an outlined field.
- Do not rely on hint text as the only label.

### Progress bars
- Teal fill on a neutral track.
- Show labels or values when progress is meaningful.
- XP, completion, and score progress must use consistent visuals.
- Animate progress subtly; avoid distracting motion.

### Subject tiles
- Use a consistent icon/illustration container and label.
- Keep icon style and size consistent.
- Use a grid with adequate spacing and touch targets.
- Subject colors may vary slightly, but remain within the overall palette and accessible contrast.

### Bottom navigation
- Keep navigation destinations stable and concise.
- Use an icon plus label; selected state uses orange emphasis.
- Use a teal or neutral center action only if it is a real, clearly defined feature and does not obstruct navigation.
- Avoid labels that are too small or low contrast.
- Respect bottom safe-area insets.

### Dialogs, bottom sheets and snackbars
- Use dialogs for critical confirmation only.
- Prefer bottom sheets for contextual actions on mobile.
- Snackbar messages should be brief and actionable.
- Avoid stacked overlays.

## 7. Home screen direction

Suggested hierarchy:
1. Compact header with brand mark, course/category selector if applicable, and notification action.
2. User summary: avatar, name, level, XP, and progress.
3. Study search.
4. Subject/category shortcuts.
5. Important learning modules such as CAT/Bank Soal, study schedule, Quest, and learning materials.
6. Continue learning or current progress.
7. Bottom navigation.

- The first screen should clearly communicate what the learner should do next.
- Prioritize a primary next step, not an overload of promotional cards.
- Keep important actions visible without requiring excessive scrolling.

## 8. CAT / exam experience

- Prioritize focus and readability; minimize decorative elements.
- Clearly display test title, section, question number, remaining time, and progress.
- Answers must have generous touch targets and clear selected/unselected states.
- Use an explicit confirmation when an action can end a test or discard answers.
- Avoid animations that interfere with timed tests.
- Keep navigation between questions predictable.
- Clearly distinguish unanswered, answered, flagged, and reviewed states without color-only indicators.
- Support accessible text scaling where practical without breaking the layout.

## 9. Learning content and PDF

- Use a reading-friendly surface and line length.
- Keep controls for bookmark, download (if supported), and document navigation predictable.
- Provide clear loading, unavailable, and retry states.
- Avoid clutter around the reading viewport.
- Ensure dark mode is comfortable for extended reading.

## 10. Quest, XP, streak and league

- Maintain a professional, understated gamification style.
- Use XP and level progress as clear feedback.
- Quest cards should communicate mission, reward, progress, and deadline/reset information.
- League standings should be easy to scan, with the user's position clearly distinguished.
- Trophy, badge, and reward graphics should be simple and consistent.
- Use celebratory motion sparingly and provide reduced-motion behavior where possible.
- Weekly reset timing must be clear and not misleading.

## 11. Premium / purchase

- Explain benefits and limits clearly before purchase.
- Maintain a consistent visual style; avoid pressure tactics or manipulative countdowns.
- Distinguish locked, unlocked, trial, and active premium states.
- Display price, billing/validity information, and confirmation clearly.
- Keep purchase flow accessible and straightforward.

## 12. Dark mode

- Dark mode uses deep green-blue backgrounds rather than black.
- Cards use progressively lighter green-blue surfaces to establish hierarchy.
- Teal and orange remain accent colors, but check their contrast against dark surfaces.
- Avoid excessively dim text, especially metadata and navigation labels.
- Do not simply invert light mode colors; use the dark tokens above.

## 13. Icons and illustrations

- Prefer one consistent icon family (e.g. Material Symbols or an existing project icon set).
- Use simple line icons with consistent stroke and scale.
- Use illustrations only when they aid recognition, motivation, or onboarding.
- Avoid mixing unrelated icon styles, emoji, clip art, and 3D illustrations on one screen.
- Ensure icons have accessible labels when interactive.

## 14. Motion and feedback

- Use short, subtle transitions (roughly 150–250 ms for ordinary UI transitions).
- Provide clear pressed, focused, loading, success, and error states.
- Avoid excessive bounce, parallax, and animation on CAT screens.
- Respect platform reduced-motion preferences.

## 15. Accessibility and responsive behavior

- Minimum touch target: 48 x 48 dp.
- Maintain contrast for text, icons, selected states, and borders.
- Don't communicate state solely through color.
- Respect safe areas and keyboard navigation where appropriate.
- Test on narrow devices, large devices, and text scaling.
- Prevent overflow, clipping, and fixed-height content traps.

## 16. Flutter implementation guidance

- Prefer Material 3 and a centralized `ThemeData`/`ColorScheme`.
- Define shared design tokens for color, spacing, radius, typography, and elevation.
- Use reusable widgets for repeated patterns: cards, buttons, subject tiles, progress, navigation, and empty/error/loading states.
- Avoid scattering hard-coded color and spacing values through screens.
- Preserve existing architecture, state management, routes, APIs, and business logic unless a separate task explicitly approves changes.
- Use the project's current conventions and dependencies; don't add packages without a clear need.
- Support light and dark themes via shared tokens.
- Keep widgets composable and avoid giant screen widgets.

## 17. Definition of done

Before considering a UI change complete:
- [ ] Light mode and dark mode have been checked.
- [ ] Spacing, typography, colors, radius, and components are consistent.
- [ ] All interactive targets are comfortably tappable.
- [ ] Loading, empty, error, success, and disabled states are handled as applicable.
- [ ] No overflow or clipping on common screen sizes.
- [ ] CAT remains readable and usable under timed conditions.
- [ ] Existing functionality and routes are preserved.
- [ ] Accessibility and contrast have been reviewed.
- [ ] UI changes have been checked against this document.

---

**Design intent:** KejarASN should feel like a modern, trusted, friendly study companion. Keep the interface light and focused, use teal as the identity, orange for meaningful emphasis, and let learning content—not decoration—take center stage.
