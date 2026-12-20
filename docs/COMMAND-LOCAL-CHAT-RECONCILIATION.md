# COMMAND / local typed CHAT reconciliation (review branch)

Original base: radianx #1331 at 5a924e67b00482f55e81ab6ba9afa75349b556ae.
Reconciled with current standalone #1331 at 9312bf56e904c08c76245c22ba733177b321f42a; retains the temporal coverage result regression from 059dc3c4.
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

Focused offline validation on Node 24.24.0: 170 tests passed (zero failures or
skips) using exact GitHub blobs for the seven test files and their transitive
source imports. The standalone COMMAND-only variant passed 168 tests with
original CHAT code; its five owned changes were published to #1331. This review
branch retains the separate #1823 implementation. Prettier 3.9.6 passes for the changed JS/test files and format/package manifests.
The OpenAI provider boundary now declares the shared helper. Full checkout build,
whole-repository formatting/boundary checks, repository-wide tests, hosted CI and
real-model/OAuth smoke tests remain unverified.
Do not merge either PR solely on this focused evidence.

Both branches also include upstream main 10c6918f. The focused test counts
above apply to the prior isolated runtime validation; the upstream merge was
checked by exact tree/patch comparison and formatting, not a fresh full suite.
