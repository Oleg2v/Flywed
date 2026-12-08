import { sitemapXml, textResponse } from '@flywed/core/endpoints';
const BUILD_DATE = new Date().toISOString().slice(0, 10);
export const GET = () => textResponse(sitemapXml(BUILD_DATE), 'application/xml; charset=utf-8');
