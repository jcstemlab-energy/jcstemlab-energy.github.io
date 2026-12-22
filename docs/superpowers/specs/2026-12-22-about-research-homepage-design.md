# About and Research Thrusts homepage redesign

## Approved scope

The owner confirmed the redesign on 2026-12-22 and requested publication after English, Simplified Chinese, Traditional Chinese, and mobile checks. Use the Smart City JC STEM Lab homepage as a reference for concise research lists, typography hierarchy and visible institutional identity, without copying its assets or changing our laboratory's research identity.

## About

- Use the existing About heading and approved introduction, with a two-column desktop layout: introduction on the left, institutional affiliations on the right.
- Clearly distinguish the host institution (City University of Hong Kong) from the funding organisation (The Hong Kong Jockey Club Charities Trust). Use the existing `assets/sponsor/cityu-logo.svg` and `assets/sponsor/JC.png`, with translated labels and alt text; preserve their original aspect ratios and retain the existing footer funding acknowledgement.
- Stack the introduction and affiliation area on smaller screens. Keep both logos readable and prevent overflow.

## Research Thrusts

- Preserve the four established research thrusts, their order, and four research programmes. Give each broad thrust concise, distinct research topic bullets and its existing icon, laid out in a balanced two-column desktop grid and one-column mobile grid.
- Keep the detailed research programmes and their full approved explanatory text below, grouped into four visually distinct blocks. Do not add claims of measured performance, new projects or partners.
- All visible labels, bullets, headings, and descriptions support the existing three-language selector. No new external asset or navigation dependency.

## Typography and responsive layout

Use a consistent scoped type scale in About and Research: 17px body text at desktop widths and 16px on mobile; shared body line height of about 1.7; section headings approximately 32px desktop and 26–28px mobile, and consistent card/programme title hierarchy. Apply suitable Chinese font fallbacks through the existing language state. Preserve the rest of the site's visual identity. Do not modify team, news, recruitment or other pages.

## Implementation and verification

1. Synchronise the publishing checkout with `origin main` and preserve existing changes.
2. Update homepage markup, translations and narrowly scoped CSS using existing assets.
3. Update content tests for the new markup, all translations, brand labels, and retention of the four topics and four programmes.
4. Verify in a browser at representative mobile, tablet and desktop widths, including switching between all three languages, image loading, font sizes and text/card overflow.
5. Commit and push only the intended files; verify the deployed content and layout.
