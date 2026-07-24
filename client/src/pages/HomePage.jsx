import FeaturedArticlesSection from '../components/FeaturedArticlesSection';
import FeaturedQuestionsSection from '../components/FeaturedQuestionsSection';
import { heroBanner } from '../banner';

// HomePage renders the landing page so App.jsx can focus on routing.
export default function HomePage() {
  return (
    <div className="bg-white text-black font-sans">
      {/* Hero banner. Was a grey "Image" placeholder; now a generated banner
          (src/banner.js), the same self-contained SVG approach as the article
          cards, so the first thing a visitor sees is not an empty box. */}
      <div className="w-full">
        <img
          src={heroBanner()}
          alt="DEV@Deakin — read, ask, and share what you are building."
          className="w-full h-64 object-cover"
        />
      </div>
      <FeaturedArticlesSection />
      <FeaturedQuestionsSection />
    </div>
  );
}
