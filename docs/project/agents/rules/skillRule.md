# Skills

Source of truth: .ai-core/<area>/skills/<name>/SKILL.md. The frontmatter name matches the directory. Description states when the skill applies. Instructions reference canonical documentation and list verification. No duplicated gameplay or architecture contracts.

Each scope exposes its own Codex and Claude plugin manifest; marketplace indexes are in .agents/plugins/marketplace.json and .ai-core/.claude-plugin/marketplace.json. Add the local marketplace and install the relevant scope plugin in the agent interface if supported. When changing a skill, bump the corresponding plugin version. Actual activation depends on agent setup; if not available read SKILL.md directly. Plugin installation/activation has not been tested in an agent session.

When changing source files, follow the scope AGENTS and relevant skill, run npm run verify and report browser/network checks actually performed.
