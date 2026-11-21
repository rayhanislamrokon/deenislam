# Stable footer boundary

`SiteFooter.tsx` and `SiteFooter.css` own this component. Other screens must not override its elements. `#deen-site-footer` scopes its styles and provides stronger specificity than generic page selectors. This is CSS isolation by convention and specificity, not a Shadow DOM boundary.

The existing visual design is preserved. Container queries use the footer's actual available width: below 760px, 760–1199px, and 1200px upward. Do not change footer scaling as part of unrelated page work. Do not set a fixed content height: text, translations and browser zoom need room to grow.

For an intentional footer change, inspect available widths of 360, 600, 900, 1200 and 1440px. Check all columns, newsletter wrapping, social icons, artwork and copyright for overlap and horizontal overflow. Keep newsletter subscription and navigation functional.
