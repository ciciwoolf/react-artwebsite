import { getAllArtworks } from '@/lib/graphql';
import { FanningDeck } from '@/components/FanningDeck';
import { Footer } from '@/components/Footer';

const DECK_SIZE = 14;
// The painting on top of the deck, in the centre of the fan, first on the wall.
const LEAD_TITLE = 'Winter Oranges';
const rank = (art) => (art.paintingTitle === LEAD_TITLE ? 2 : art.slideshow === true ? 1 : 0);

export default async function Home() {
  const artworks = await getAllArtworks();
  // Paintings with an image (digital pieces are videos): the lead painting,
  // then featured ones, then the rest.
  // Some paintings exist as two Contentful entries pointing at the same
  // Cloudinary image, so de-duplicate on the image's public id.
  const seen = new Set();
  const works = artworks
    .filter((art) => art.mediaUrl)
    .sort((a, b) => rank(b) - rank(a))
    .filter((art) => {
      const id = art.mediaUrl.split(/\/v\d+\//).pop();
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    })
    .slice(0, DECK_SIZE);

  return (
    <main>
      <FanningDeck works={works} />
      <Footer />
    </main>
  );
}
