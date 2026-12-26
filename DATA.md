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

## Launch and scaling model

The optional `provider.comparison` entry describes one example plan. Record its plan name, monthly base amount (`monthly` or null if unverified), currency, term, pricing caveats, growth path, original sources and review date. The first source covers pricing. The four `steps` values describe arranging a server, connecting an external model account, sourcing expansion capacity outside the host and migrating data manually, in that order. Use `customer` for work the customer must do, `host` when the path avoids that extra task, and `unknown` when the evidence is insufficient. Verify pricing, terms and expansion separately. Never infer automatic migration from a list of plans.

Use the regular one-month renewal for `monthly` and set `basis` to `renewal`. When only a standard price is published, use `standard`. Use `metered` for monthly equivalents of daily or hourly charges. Record the billing `unit` independently of `agents` and its short label `mapAgents`. For `unknown` or `unavailable` prices, use null. Exclude introductory offers and longer-term discounts from the budget. The optional `prepay` list records `months`, the complete upfront `total` and optionally `renewalMonthly` for the same term. Quote amounts before tax in the plan currency. Document checkout differences without storing cart URLs.

The budget compares a single billing unit, including packages per 30 days. It does not compute total spend. Unpriced offers stay visible. The table stores native currency. The USD filter uses the dated [ECB reference rate](https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/eurofxref-graph-usd.en.html) in [model.mjs](docs/explorer/model.mjs), rounding to cents.

### Estimated time

These adjustable defaults are illustrative minutes chosen for planning. No stopwatch trials or provider-specific speed measurements informed them.

- Start with 5 minutes for the first role. Add 15 to arrange an external server and 5 for an external model account where required.
- Add 3 minutes per additional role. With N roles, a lead requires N − 1 connections and all pairs require N × (N − 1) / 2. Each connection is tested once for 1 minute.
- Where both manager coordination and shared tasks are documented, assume the shared workflow routes handoffs after role setup. Otherwise show a range from shared routing to 4 extra minutes of manual configuration per connection. A range describes alternative scenarios. Unknown routing support does not establish a limitation. Review runtime compatibility and permissions before relying on either path.
- If the user includes a capacity increase with two or more roles, add 15 minutes for external capacity and 20 for manual data transfer where required. For each unresolved duty, include its time only at the high end. No increase is assumed by default.
- The model reports the estimate midpoint scaled as 20 × log₂(1 + minutes / 10) and capped at 100. The map fits the uncapped logarithmic midpoints to the range across all hosts, with ties at the origin if every time is equal. The other two axes use exact fractions of listed checks divided by total checks. Axes and points share an orthographic projection. The exact view groups identical coordinates before camera rotation. The metric definitions are in [model.mjs](docs/explorer/model.mjs). A platform-level check can depend on a specific runtime such as Paperclip. Runtime availability and pricing for the selected setup need separate confirmation.

Evidence coverage counts listed and conditional answers across the 40 distinct checks in the eight priority groups. Each answer counts once, regardless of slider settings or whether several checks share a source. The split shows checks backed by provider documentation and by maintainer UI review. Planned and unknown answers count toward the denominator only. Coverage does not change match points, sort order, planet size or coordinates. The full catalog view includes additional features outside those checks.

A side-by-side link sets `host` and `vs` to two distinct catalog IDs. The older `compare` parameter still opens the setup-time comparison. Search and differences filters are local to the open comparison.

The URL fragment stores the role count, layout, optional capacity change, eight minute assumptions, budget, priorities, camera, exact-point mode and optional comparison host. Changing a scenario never modifies catalog data.

For every plan with `billing` set to `included`, supply an `allowance` object. Use `map` for the unit and reset period in at most 24 characters, `atLimit` for the immediate consequence or known top-up cost, `details` for model scope, conversion and reset rules, and `example` for a concrete scenario with explicit assumptions. Cite the plan and any separate policies in `sources`. Identify unknown rates and avoid equating credits with requests. Leave `allowance` out of other plans.

Each comparison includes `billing` (included allowance, starter credits, separate model access or unknown, encoded as included/credits/separate/unknown), a short `usage` label, `agents` for the plan example or limit, and `capacity` explaining concurrency and other constraints. Source both model and capacity claims in `sources`. Keep examples distinct from limits. Use “Agent count unknown” when only an instance count is documented.
