// Current-only production dispatcher. Historical catalogues are migration oracles only.
import catalogue from './schema/webuiRu-current.json';
import { createFlatResolver } from './webuiRuFlatResolver';

const resolver = createFlatResolver(catalogue);
export const { schemaText, schemaActionName, canTranslateSchema, schemaEdition } = resolver;
