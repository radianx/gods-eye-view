# COMMAND / local typed CHAT reconciliation (review branch)

Base: radianx #1331 at 5a924e67b00482f55e81ab6ba9afa75349b556ae.
CHAT changes adapted from CaliMiller #1823 at 561e31fd7feeec3e547860b78c40fde5d18f9a02 (2026-12-19).
The three CHAT runtime/test files had identical pre-change blobs on the COMMAND
head and #1823's base, so the CHAT changes can be carried without replacing
COMMAND-owned implementations.

## Boundaries

- CHAT keeps its fixed operator-configured model and separate
  OPENAI_CHAT_BASE_URL / OPENAI_CHAT_API_KEY. Custom endpoints are not a
  guarantee of local execution, privacy or zero cost. Restart after changing
  destination or dedicated key. Injected cloud credential resolvers are never
  called for the custom endpoint.
- COMMAND retains explicit provider selection, OLLAMA_BASE_URL,
  OPENROUTER_BASE_URL, model listing and capability probes, allowlists, context
  gates and its own key policy. A CHAT override cannot modify those.
- Both use a pure common URL normalizer, completion endpoint builder and
  bearer-header formatter. Non-HTTP(S), credentials, queries and fragments
  are rejected before COMMAND discovery/completion or CHAT upstream requests.
- ChatGPT OAuth account discovery, storage, binding, Responses continuation,
  history and tool validation are not changed. Voice and HUD are not changed.
- CHAT keeps its own 96-message and 512 KiB guards, tool pair validation,
  invalidCalls and same-site/rate/deadline/redirect checks. COMMAND keeps
  its history and correction loop. Do not unify the route handlers or treat
  transport-compatible models as necessarily tool-capable.
- The public keyless CHAT placeholder is excluded from secret echo checking;
  explicitly configured keys still use the existing secret echo guard.

## Verification

Run in the combined checkout with the repository's supported Node version:

```sh
node --test server/providers/common/chatCompletions.test.mjs server/providers/common/textChatServer.test.mjs src/agent/routes.test.mjs src/agent/upstream.test.mjs src/agent/registry.test.mjs src/agent/toolSchema.test.mjs
npm run build
npm run format:check
npm test
```

The branch is a review candidate, not a claim of passing CI or real-model/OAuth
validation. Keep the original PR head unchanged until these gates and an
operator-controlled local endpoint smoke test pass.
