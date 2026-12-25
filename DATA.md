# Hosting data format 1.1

[providers.json](docs/providers.json) is the source for the 3D atlas, searchable finder, comparison table and product guide. The original lookup `provider.features[id]` and all existing IDs still work. Add fields in minor versions. Renaming a key, removing a field, changing its meaning or changing a tuple requires a migration and a major version.

| Field | How to use it |
| --- | --- |
| `schemaVersion` | Read the major version before importing. Ignore unknown optional fields. |
| `reviewed` | Date of the last catalog review. Check individual claims for their own dates. |
| `groups[group][id]` | Presentation group and human-readable label. Use the stable ID across languages and label changes. |
| `capabilities[id].problem` | What goes wrong or takes effort without the feature. |
| `capabilities[id].useCase` | A realistic example, not a testimonial or a measured outcome. |
| `capabilities[id].value` | How the capability helps someone doing that work. |
| `provider.id` | Stable ID of a specific offering. One vendor may have several products. |
| `provider.features[id]` | Pair of source key and product-specific explanation. Resolve the key in `provider.sources`. Missing means unknown. |
| `provider.details[id].where` | Screen, task or documentation area to start with. |
| `provider.details[id].limits` | Restrictions, required setup, coverage, cost or operational caveats. |
| `provider.details[id].availability` | `listed` for current features, `conditional` for extra eligibility checks. Check product and feature limits even on an exact match. |
| `provider.details[id].evidence` | `public-documentation` for provider material, `maintainer-review` for first-party UI or code review. The latter links to related context and should not be read as independent verification. |
| `provider.details[id].reviewed` | Review date in YYYY-MM-DD format. Update only the claims you rechecked. |
| `provider.roadmap[]` | Separate maintainer announcements with a status, review date and note. Never include these in current matches. |

## Add a claim

Use an existing capability if it answers the same buyer question. Keep platform-neutral benefits in the catalog and product behavior in the provider entry. Name a new capability only when someone could reasonably select it independently. Give each source a stable key. Include any plan, permission, version, device or integration restrictions that affect the outcome. State affiliations.

For example, offering either of two runtimes does not establish that both can run at once. A missing entry cannot be used to claim another product lacks a capability. Avoid ranking by total feature count. Reviews cover different amounts of each product and a provider may require separate plans for selected capabilities.

## Read a claim

```js
const data = require('./docs/providers.json')
const id = 'daily-news'
for (const provider of data.providers) {
  const match = provider.features[id]
  if (!match) continue
  const [ref, description] = match
  console.log(provider.name, {
    description,
    ...data.capabilities[id],
    ...provider.details[id],
    source: provider.sources[ref]
  })
}
```

Run `node --test` and `node build.mjs` before submitting. Include the generated files. Use the public URLs and original descriptions only. Never include private workspace data.

## Atlas view compatibility

Each priority has five distinct capability IDs. Keep the first six URL weights in their original order. Mobile access and business operations occupy slots seven and eight. Older six-weight links open with both new sliders off. Android and messaging integrations moved from voice and teamwork to mobile access. Spoken replies and team voice now fill those two places, so a saved view can show different coverage. Android and iOS mean the provider’s own app. A third-party messaging integration earns only the messaging point. Phone browser access needs evidence of using the service on a phone. A phone-specific web layout needs separate evidence of adapted controls.

The atlas exposes roadmap announcements separately as planned, including when another provider already lists the capability. No announcement counts as an available feature.
