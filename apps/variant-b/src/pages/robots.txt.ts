import { robotsTxt, textResponse } from '@flywed/core/endpoints';
export const GET = () => textResponse(robotsTxt());
