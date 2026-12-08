import { textResponse } from '@flywed/core/endpoints';
import { homeLlmsTxt } from '@flywed/core/seo';

export const GET = () => textResponse(homeLlmsTxt('he', 'Variant A'), 'text/markdown; charset=utf-8');
