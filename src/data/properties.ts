import { getCollection } from 'astro:content';

export function getPublishedProperties() {
  return getCollection('properties', ({ data }) => data.publication === 'published');
}
