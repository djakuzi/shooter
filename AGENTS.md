# AGENTS

Start with README and CONTRIBUTING. Read the applicable local AGENTS and skills before changes. Reference organization: djakuzi/blind, development, tree ddcac427c37c72275afd77f938015ab9ad816ab3. Adapt principles, never copy unrelated Blind rules or platform layers.

- apps/client: browser entry, UI, input, session and transport.
- engine: rendering-independent geometry and Babylon presentation.
- game: authoritative simulation, arena definition, rules and bot.
- docs: architecture, gameplay and workflow; index.md, rules/, sections/.
- .ai-core: scoped agent skills; .github: verification and PR template.

Game imports only engine geometry, engine does not import game or client. Client consumes both; transport is isolated from game rules. No hidden changes to contracts; update docs and tests with behavior changes. Prefer small feature branches from development and PRs with actual verification. No assertion of passing visual or network tests without evidence. Do not add a framework or service without a concrete need.

Local skill marketplaces follow Blind: .ai-core/.claude-plugin/marketplace.json and .agents/plugins/marketplace.json. Plugins can be installed from the local marketplace; activation is not assumed. Read SKILL.md directly when unavailable. See docs/project/agents/rules/skillRule.md.
