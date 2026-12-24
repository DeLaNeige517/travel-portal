/// <reference types="vite/client" />

declare module 'virtual:portal-registry' {
  import type { PortalRegistryPayload } from './data/tripSchema';
  const payload: PortalRegistryPayload;
  export default payload;
}
