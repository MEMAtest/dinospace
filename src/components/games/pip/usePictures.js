import { useEffect, useState } from 'react';
import { drawPictures } from './cadetPictures.js';

// The pictures for a screen. They come a moment after the screen itself.
export function usePictures(ids, builds) {
  const [pictures, setPictures] = useState({});
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        setPictures(drawPictures(ids, builds));
      } catch (error) {
        console.warn('No pictures', error);
      }
    }, 30);
    return () => clearTimeout(timer);
  }, [ids, builds]);
  return pictures;
}
