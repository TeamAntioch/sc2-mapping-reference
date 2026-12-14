// What every Ranked Search's finder opens with: the embeddings model from .search/models, and the
// translator and language detector when their keys are set. scripts/build-search-index.mjs put
// the model there, so a request never downloads it.
//
// No gateway key, no translator: Asks are searched as typed. The detector is only for a translator
// to use, so it needs the TypeSafe key as well. Jev's key is only TYPESAFE_API_KEY, never a key
// file a finder's `login` saves on this machine.

import path from "node:path";

import {
  type Embedder,
  localEmbedder,
} from "@team-antioch/sc2-finder-kit/embedder.js";
import {
  cachingTranslator,
  gatewayTranslator,
} from "@team-antioch/sc2-finder-kit/gateway-translator.js";
import { jevLanguageDetector } from "@team-antioch/sc2-finder-kit/jev-language-detector.js";
import {
  cachingDetector,
  type LanguageDetector,
} from "@team-antioch/sc2-finder-kit/language-detector.js";
import type { Translator } from "@team-antioch/sc2-finder-kit/translator.js";

export type FinderKit = {
  readonly embedder: Embedder;
  /** For a finder's options: the translator and detector, each only when it is set up. */
  readonly translation: {
    readonly translator?: Translator;
    readonly languageDetector?: LanguageDetector;
  };
  /** The TypeSafe key, for Jev; none means the Asks aren't graded. */
  readonly jevKey: string | undefined;
};

/** The .search/ folder scripts/build-search-index.mjs writes. */
export const searchDir = (): string => path.join(process.cwd(), ".search");

export async function openFinderKit(): Promise<FinderKit> {
  // The weights are in .search/models already; never fetch them on a request.
  const { env } = await import("@huggingface/transformers");
  env.allowRemoteModels = false;
  const embedder = await localEmbedder({
    cacheDir: path.join(searchDir(), "models"),
  });
  const jevKey = process.env.TYPESAFE_API_KEY?.trim() || undefined;
  const gatewayKey = process.env.VERCEL_API_GATEWAY_KEY?.trim();
  const translator = gatewayKey
    ? cachingTranslator(gatewayTranslator({ apiKey: gatewayKey }))
    : undefined;
  const languageDetector =
    translator && jevKey
      ? cachingDetector(jevLanguageDetector({ apiKey: jevKey }))
      : undefined;
  return {
    embedder,
    translation: {
      ...(translator ? { translator } : {}),
      ...(languageDetector ? { languageDetector } : {}),
    },
    jevKey,
  };
}
