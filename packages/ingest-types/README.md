# @comfyorg/ingest-types

TypeScript types and Zod schemas generated from Comfy Cloud's ingest API spec. The fork keeps the package because kept code imports it: `packages/api-client`, `packages/assets-core`, and files across `src/`, among them `src/utils/executionErrorUtil.ts`, `src/stores/executionStore.ts` and `src/platform/assets/services/assetService.ts`.

To regenerate, put a copy of the spec at `openapi.yaml` in this folder or point `INGEST_OPENAPI_SOURCE` at one, then run `pnpm --filter @comfyorg/ingest-types generate`. The spec is not in this repository.
