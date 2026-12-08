import { textResponse } from '@flywed/core/endpoints';
import { homeLlmsTxt } from '@flywed/core/seo';

export const GET = () => textResponse(homeLlmsTxt('he', 'Variant B'), 'text/markdown; charset=utf-8');
