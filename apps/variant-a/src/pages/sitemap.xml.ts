import { sitemapXml, textResponse } from '@flywed/core/endpoints';
const BUILD_DATE = new Date().toISOString().slice(0, 10);
// Variant A builds the Hebrew homepage only
export const GET = () => textResponse(sitemapXml(BUILD_DATE, { routes: ['home'], locales: ['he'] }), 'application/xml; charset=utf-8');
