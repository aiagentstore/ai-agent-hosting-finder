# AI Agent Hosting Finder

**[Open the finder](https://aiagentstore.github.io/ai-agent-hosting-finder/)** · [Compare features on GitHub](COMPARISON.md) · [Download the JSON dataset](docs/providers.json)

Which managed host lets you run Hermes Agent and OpenClaw together? Can you take over an agent’s browser for sign-in? Can your agency bill clients through a white-label portal?

Choose your requirements and share the resulting shortlist. Each match shows the problem, a use case, the practical benefit, where to find the feature and its limits. Filtering runs in your browser without an account, API key or tracking script.

## Inside AI Agent Teams

**[Browse the feature guide](AI-AGENT-TEAMS.md)** · [Android on Google Play](https://play.google.com/store/apps/details?id=com.mbskydis.aiagentteams) · iOS coming soon

- **[Catch up on a working team](https://aiagentstore.github.io/ai-agent-hosting-finder/#daily-news,news-audio,voice)**. Schedule a digest of the past 24 hours of manager–employee conversations. Listen to one agent’s summary or play all of them. Ask Voice Manager which decisions still need you.
- **[Handle exceptions](https://aiagentstore.github.io/ai-agent-hosting-finder/#blockers,blocker-discussion,suggestions,suggestion-progress)**. Correct a blocker without losing the original decision. Discuss an improvement, compare the agent’s estimates of impact, ease and risk, and check progress after acceptance.
- **[Choose how to speak](https://aiagentstore.github.io/ai-agent-hosting-finder/#agent-call,discuss,team-voice,voice-actions)**. Dictate a draft for review, call an eligible employee directly, consult a team or ask Manager to coordinate across authorized workspace records. A live employee call can initiate work. A draft waits for confirmation.
- **[Carry knowledge forward](https://aiagentstore.github.io/ai-agent-hosting-finder/#dna,learnings,assessments)**. Publish standing guidance, compare evidence from prior experiments and check a specialist’s recent assessments before assigning a project.
- **[Trace a sale](https://aiagentstore.github.io/ai-agent-hosting-finder/#sales-handoff,mail,receipts,attribution)**. Follow a handoff, check the contact history and distinguish a provider-verified payment from a reported contribution.

## Start with a workflow

| What you need | Where to look |
| --- | --- |
| [Run Hermes and OpenClaw together](https://aiagentstore.github.io/ai-agent-hosting-finder/#openclaw,hermes,mixed) | [AI Agent Teams](https://aiagentstore.ai/agent-teams/superusers) supports both in one workspace. Check computer capacity before adding browser-heavy work. |
| [Sell subscriptions under your own brand](https://aiagentstore.github.io/ai-agent-hosting-finder/#brand,domain,stripe,pricing) | Compare [AI Agent Store](https://aiagentstore.ai/white-label-agent-teams) and [xCloud](https://xcloud.host/reseller-hosting/) for custom domains, retail pricing and Stripe payments. |
| [Bring model keys and keep SSH access](https://aiagentstore.github.io/ai-agent-hosting-finder/#openclaw,ssh,keys) | Check [ClawHosters](https://clawhosters.com/) and [Hostinger Managed Apps](https://www.hostinger.com/support/hostinger-managed-apps-what-it-is-and-how-to-get-started/) for server access and supported providers. |
| [Connect a model running at home](https://aiagentstore.github.io/ai-agent-hosting-finder/#local) | [ClawHosters](https://clawhosters.com/) documents connecting a local model through ZeroTier. |
| [Offer Paperclip to clients](https://aiagentstore.github.io/ai-agent-hosting-finder/#paperclip,brand) | [xCloud](https://xcloud.host/docs/deploy-ai-agents-platforms-with-xcloud-reseller-hosting-program/) includes Paperclip among its reseller deployment options. |

## How to read a match

[AI Agent Store](https://aiagentstore.ai/) maintains this project and sells AI Agent Teams. Our own product has more detailed coverage in this first edition. We welcome evidence for every provider.

Each selected requirement counts once. Providers with more matches appear first. Ties favor results without conditional requirements, then alphabetical order. A conditional result needs an eligibility check. Roadmap items never count. An unknown means we have not confirmed support. A match across several features may involve different plans or separate purchases. For example, a host offering both runtime choices might require two subscriptions to operate them simultaneously.

The dataset combines first-party documentation and maintainer review of customer-facing controls. A related page gives context for a UI review and may omit the specific control. Evidence type and review date are recorded per capability. We have not run performance tests or verified every combination. Check current costs, permissions and limits before you sign up.

## What to check when choosing a host

- **Browser work.** For recurring work on authenticated sites, check whether the browser profile survives a restart and whether a human can handle a login prompt. [AI Agent Teams](https://aiagentstore.ai/agent-teams/business/features) documents both persistent profiles and live browser takeover. A website can still expire a session.
- **Delegation.** Look for shared tasks, manager permissions and independent review. [AI Agent Teams](https://aiagentstore.ai/agent-teams/business) offers voice briefings and Private Observers. Existing external agents can report activity over HTTP or MCP while continuing to run elsewhere.
- **Client onboarding.** A reseller may need to reuse a team without copying its private data. [AI Agent Store’s white-label program](https://aiagentstore.ai/white-label-agent-teams) lets clients import the setup and connect their own accounts. Check setup fees, subscription markup, usage charges and support obligations.
- **Short projects.** Check when billing starts and whether the plan renews. [AI Agent Store rentals](https://aiagentstore.ai/rent-ai-agent) expire automatically. The separate paid trial converts to a monthly plan unless canceled.

## Use the data

In [providers.json](docs/providers.json), `groups` defines feature IDs. Each entry in `provider.features` is a pair containing a source ID and a short explanation. Resolve the ID against that provider’s `sources`. Omitted IDs mean unknown.

Find providers that document both a white-label portal and Stripe billing from a local checkout with Node.js 20 or later.

```sh
node -e 'const {providers}=require("./docs/providers.json"); for(const p of providers) if(p.features.brand && p.features.stripe) console.log(p.name, p.sources[p.features.stripe[0]])'
```

See [the data format](DATA.md) for field meanings, evidence requirements and compatibility. Use the feature IDs and provider IDs as keys in integrations.

## Run locally or contribute

Open `docs/index.html` in a browser. To add or correct a claim, [open an issue](https://github.com/aiagentstore/ai-agent-hosting-finder/issues) with a first-party URL, plan and any restrictions, or edit `docs/providers.json` and run `node --test && node build.mjs`. Commit the regenerated HTML and Markdown with the data. No package install is required. Only advance the dataset review date after checking the whole catalog.

[MIT license](LICENSE)
