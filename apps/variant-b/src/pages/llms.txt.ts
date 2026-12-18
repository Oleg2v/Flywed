import { textResponse } from '@flywed/core/endpoints';
import { siteLlmsTxt } from '@flywed/core/seo';

export const GET = () => textResponse(siteLlmsTxt('Variant B'), 'text/markdown; charset=utf-8');
