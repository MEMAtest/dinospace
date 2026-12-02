export const storySpellingLetters = (text) => {
  const spelled = text?.match(/(?:^|[^\p{L}\p{N}])([A-Z](?:(?:\s*[-–—,]\s*|\s+and\s+)[A-Z]){1,9})(?![\p{L}\p{N}])/u)?.[1];
  return spelled?.match(/[A-Z]/g) || [];
};

export const storyPageArtDirection = (page) => {
  if (!storySpellingLetters(page.text).length) return page.imagePrompt;
  return 'A warm close portrait of the main character looking happy and proud, with their friends nearby in the world shown on the reference cover. Focus on their faces and expressions. Keep their hands, paper, books, blocks and all writing surfaces out of view. No letters, symbols, marks or writing anywhere in the image.';
};
