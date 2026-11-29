import type PhotoSwipe from "photoswipe";

/**
 * Gives the lightbox's opening thumbnail the full-size picture's exact shape. PhotoSwipe sizes it by
 * width alone, so a thumbnail whose height was rounded would jump when the picture replaces it.
 * Pass as a Gallery's onBeforeOpen.
 */
export const fitPlaceholder = (pswp: PhotoSwipe) => {
  pswp.on("contentAppend", ({ content }) => {
    const placeholder = content.placeholder?.element;
    if (placeholder instanceof HTMLImageElement && content.width && content.height) {
      placeholder.style.aspectRatio = `${content.width} / ${content.height}`;
    }
  });
};
