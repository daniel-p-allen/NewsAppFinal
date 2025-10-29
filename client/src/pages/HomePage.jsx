
import FeaturedArticlesSection from '../components/FeaturedArticlesSection';
import FeaturedQuestionsSection from '../components/FeaturedQuestionsSection';




// HomePage renders the landing page for the app so App.js can now focus solely on routing.

export default function HomePage() {
  return (
    <div className="bg-white text-black font-sans">
      
      {/* Hero banner */}
      <div className="h-64 bg-gray-300 flex items-center justify-center">
        <span className="text-xl text-gray-700">Image</span>
      </div>
      <FeaturedArticlesSection />
      <FeaturedQuestionsSection />
      
      
    </div>
  );
}
