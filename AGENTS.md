# Expo HAS CHANGED

Read the exact versioned docs at https://docs.expo.dev/versions/v57.0.0/ before writing any code.

# Footer layout contract

The user requires the existing footer design and responsive scaling to remain stable.
- Footer markup/behaviour belongs in `web/app/components/SiteFooter.tsx`; all footer styles belong in `web/app/components/SiteFooter.css`.
- Do not edit these files for unrelated page work, or add footer overrides to globals.css, shared styles, layouts, or individual pages.
- Do not target `#deen-site-footer` or its descendants from outside SiteFooter.css.
- Footer sizing follows its own inline-size container, not the browser viewport. Preserve its current artwork, spacing, typography, social icons, and container breakpoints.
- When the user explicitly requests footer changes, check narrow mobile, tablet, laptop and wide desktop widths (including reduced available width beside the sidebar). Do not replace responsive sizing with a fixed height or page-specific scaling.
