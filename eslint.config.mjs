import { defineConfig } from "eslint/config";
import nextCoreWebVitals from "eslint-config-next/core-web-vitals";

export default defineConfig([
  ...nextCoreWebVitals,
  {
    rules: {
      "@next/next/no-img-element": "off",
      // The site's links are all plain <a>: each page is loaded afresh.
      "@next/next/no-html-link-for-pages": "off",
    },
  },
]);
