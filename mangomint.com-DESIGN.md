---
version: alpha
name: Mangomint
description: A polished, friendly SaaS system for salon and spa operators with a soft gradient backdrop and energetic magenta accent.
colors:
  primary: "#bc269b"
  secondary: "#191e49"
  tertiary: "#fcfafa"
  neutral: "#ffffff"
  surface: "#fcfafa"
  on-surface: "#191e49"
  accent-soft: "#f2c8e8"
  accent-wash: "#e8d3ff"
  muted-line: "#e9e6ee"
  success: "#39c06f"
  warning: "#f5b84b"
  error: "#e24b5b"
typography:
  headline-display:
    fontFamily: tt-commons-pro
    fontSize: 54px
    fontWeight: 620
    lineHeight: 60px
    letterSpacing: -1.62px
  headline-lg:
    fontFamily: tt-commons-pro
    fontSize: 40px
    fontWeight: 620
    lineHeight: 52px
    letterSpacing: -1.44px
  headline-md:
    fontFamily: tt-commons-pro
    fontSize: 29px
    fontWeight: 620
    lineHeight: 40px
    letterSpacing: -1px
  headline-sm:
    fontFamily: tt-commons-pro
    fontSize: 22px
    fontWeight: 620
    lineHeight: 40px
    letterSpacing: -1px
  body-lg:
    fontFamily: tt-commons-pro
    fontSize: 17px
    fontWeight: 540
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: tt-commons-pro
    fontSize: 16px
    fontWeight: 500
    lineHeight: 24px
    letterSpacing: 0px
  body-sm:
    fontFamily: tt-commons-pro
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: tt-commons-pro
    fontSize: 17px
    fontWeight: 540
    lineHeight: 24px
    letterSpacing: 0px
  label-md:
    fontFamily: tt-commons-pro
    fontSize: 13px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.04em
  label-sm:
    fontFamily: tt-commons-mono
    fontSize: 16px
    fontWeight: 500
    lineHeight: 24px
    letterSpacing: 0.39px
  caption:
    fontFamily: tt-commons-pro
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.06em
rounded:
  none: 0px
  sm: 8px
  md: 16px
  lg: 30px
  xl: 56px
  full: 9999px
spacing:
  xs: 6px
  sm: 14px
  md: 24px
  lg: 40px
  xl: 60px
  gutter: 80px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.tertiary}"
    typography: "{typography.body-lg}"
    rounded: "{rounded.full}"
    padding: "16px 36px 17px"
    height: "56px"
  button-primary-hover:
    backgroundColor: "#a91f8c"
    textColor: "{colors.tertiary}"
    rounded: "{rounded.full}"
  button-secondary:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.secondary}"
    typography: "{typography.body-lg}"
    rounded: "{rounded.full}"
    padding: "16px 36px 17px"
    height: "56px"
  button-tertiary:
    backgroundColor: "transparent"
    textColor: "{colors.primary}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.none}"
    padding: "0px"
  button-link:
    backgroundColor: "transparent"
    textColor: "{colors.secondary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.none}"
    padding: "0px"
  card:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.secondary}"
    rounded: "{rounded.lg}"
    padding: "20px 20px 20px 80px"
  chip:
    backgroundColor: "#f0d7ef"
    textColor: "{colors.secondary}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
    padding: "10px 18px"
  input:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.secondary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: "14px 16px"
  nav-item:
    backgroundColor: "transparent"
    textColor: "{colors.secondary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.none}"
    padding: "10px 12px"
---
# Mangomint

## Overview
Mangomint feels polished, optimistic, and quietly premium, with a friendly SaaS tone rather than a corporate one. The interface is aimed at salon and spa operators, so it balances operational clarity with a beauty-forward mood through soft gradients, rounded pills, and a vivid magenta accent. The layout is spacious and highly visual, with strong hierarchy and plenty of breathing room around key marketing messages and CTAs.

## Colors
- **Primary (#bc269b):** The signature magenta accent used for primary actions, highlights, active states, and small brand moments. It gives the system energy without becoming neon.
- **Secondary (#191e49):** A deep indigo used for core text, navigation, and high-contrast UI structure. It reads as trustworthy and more editorial than standard gray-black.
- **Surface (#fcfafa):** The warm off-white backdrop that softens the page and keeps the overall feel light and approachable.
- **Neutral (#ffffff):** Clean white used for cards, buttons, and panels where clarity and separation are needed.
- **On-surface (#191e49):** The main readable text color on light backgrounds; it anchors the UI and maintains legibility.
- **Accent-soft (#f2c8e8):** A pale pink wash for low-emphasis decorative areas, chips, and soft highlights.
- **Accent-wash (#e8d3ff):** A lavender tint that supports the background gradient and helps the brand feel playful and modern.
- **Muted-line (#e9e6ee):** A subtle border and divider color for separators, inputs, and quiet UI outlines.
- **Success (#39c06f):** Used sparingly for positive status markers and “enabled” states.
- **Warning (#f5b84b):** Reserved for attention states, badges, and cautionary indicators.
- **Error (#e24b5b):** Reserved for validation and destructive states; it should remain rare and purposeful.

## Typography
The system is built around Tt Commons Pro for almost all interface and marketing copy, giving the brand a rounded, modern, highly legible voice. Headings are bold and compact, with tight negative letter spacing that makes the large display copy feel confident and premium. Body text stays clean and readable at 16–17px with moderate line height, while labels and navigation often use slightly increased tracking for a refined, app-like feel.

Use `headline-display`, `headline-lg`, `headline-md`, and `headline-sm` for hero and section hierarchy. Use `body-lg` and `body-md` for primary content, and `body-sm` for compact supporting copy and tertiary actions. `label-md` and `caption` work well for navigation, buttons, and small interface metadata. `label-sm` reflects the mono-style utility text seen in the product imagery and should be used sparingly for technical or dashboard-like moments.

## Layout
The layout is centered and generously spaced, with a fixed-max-width marketing container that keeps the hero and navigation compact even on very wide screens. Vertical rhythm follows a roomy scale based on 6px, 14px, 24px, 40px, and 60px increments, which creates a soft but structured cadence. Sections use large gutters and generous top spacing so the page feels airy rather than dense.

Cards and product previews sit in large, rounded containers with ample internal padding, especially where UI mockups or dashboards are shown. Primary content is centered in the hero, while supporting UI elements fan out in a layered composition beneath it. Buttons and chips maintain comfortable internal padding so they remain easy to scan and tap.

## Elevation & Depth
Depth is achieved with soft shadowing and strong tonal separation rather than heavy stacking. Shadows are subtle but present on white cards and selected controls, creating a floating effect against the pastel background without making the interface feel heavy. Many elements rely on clean borders, white surfaces, and contrast against the off-white canvas instead of dramatic elevation.

The design also uses a large ambient gradient background to create perceived depth across the hero. Since much of the system is flat and minimal, hierarchy comes from color, spacing, and scale more than from shadow complexity.

## Shapes
The shape language is highly rounded and friendly. Primary buttons use `rounded.full` for pill-shaped emphasis, while cards and panels use `rounded.lg` for softer architectural containers. Inputs and small controls sit between `rounded.md` and `rounded.lg`, preserving the polished, beauty-industry feel.

Avoid sharp corners unless a component is intentionally utilitarian or data-dense. The overall mood should remain smooth, soft, and approachable.

## Components
Buttons are the most expressive component in the system. `button-primary` is magenta, pill-shaped, and high-emphasis, intended for the strongest conversion action such as “Try it now.” `button-secondary` is white with dark text and should feel quieter but still prominent; it works well alongside the primary button. `button-tertiary` and `button-link` are minimal text actions for navigation, secondary exploration, and in-flow references. Keep button padding generous and maintain the 56px height for desktop-facing CTAs.

Cards use `card` with a white surface, subtle shadow, and very large left padding when paired with icon or media-driven content. They should feel crisp and content-rich, not cramped. Inputs should follow the same soft geometry, using `input` with a white background, subtle outline, and readable body text. Use `chip` for the floating category pills; they should be compact, softly tinted, and rounded full to support quick scanning.

Navigation items should remain understated, with dark text on transparent backgrounds and enough horizontal padding to keep the header calm. When states are active, prefer color and slight tonal fills over heavy outlines. Any small badges or status markers should remain secondary to the main action hierarchy.

## Do's and Don'ts
- Do keep the magenta primary action as the clearest call to action on the page.
- Do preserve the airy spacing and centered hero composition; the system relies on breathing room.
- Do use Tt Commons Pro for most text so the interface stays cohesive and premium.
- Do keep shadows soft and restrained; rely on contrast and color for hierarchy.
- Don't introduce sharp rectangular buttons or cards that fight the brand’s rounded softness.
- Don't overuse bright accent colors beyond the primary magenta and gentle pink/lavender tints.
- Don't make body copy overly small or tightly tracked; readability should stay high.
- Don't crowd the layout with dense borders, heavy dividers, or rigid grid lines.