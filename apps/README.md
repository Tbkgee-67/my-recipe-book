# Standalone Recipe Apps — test branch

This branch adds five installable web apps under separate paths:

- Meals: `/apps/meals/`
- Baking: `/apps/baking/`
- Sourdough: `/apps/sourdough/`
- Smoking & Curing: `/apps/smoking/`
- Brewing: `/apps/brewing/`

Each app has its own PWA manifest, service-worker scope, localStorage namespace, IndexedDB photo store, and local backup/restore workflow. The existing root app files are not changed.

On first launch, each app imports only its matching section from the existing app's browser storage and copies only that section's recipe photos. After import, each app stores changes independently. No Google Drive connection is copied, so the apps do not accidentally sync to one shared backup.

This is a development branch. The new paths will not be available through the live GitHub Pages site until this change is reviewed and merged.