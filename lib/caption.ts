import type { UIElementData } from "photoswipe";

/** A lightbox caption: the name, and on its own line the description if there is one. */
export const captionText = (name: string, description?: string) =>
  description ? `${name}\n${description}` : name;

/**
 * Shows the captions captionText makes, with the name in bold. Pass as a Gallery's uiElements, in
 * place of its withCaption, which shows a caption as one run of plain text.
 */
export const CAPTION_ELEMENTS: UIElementData[] = [
  {
    // The name withCaption uses, so globals.css styles both.
    name: "default-caption",
    order: 9,
    isButton: false,
    appendTo: "root",
    onInit: (element, pswp) => {
      pswp.on("change", () => {
        const caption: string = pswp.currSlide?.data.caption ?? "";
        const [name, ...description] = caption.split("\n");
        const strong = document.createElement("strong");
        strong.textContent = name;
        element.replaceChildren(
          ...(name ? [strong] : []),
          ...(description.length
            ? [document.createElement("br"), description.join(" ")]
            : []),
        );
      });
    },
  },
];
