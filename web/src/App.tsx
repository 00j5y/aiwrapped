import { Cta, Features, Footer, Genres, Hero, Nav, Privacy, Providers, Statement } from './components/Landing';
import { Generate } from './components/Generate';

export default function App() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <Statement />
        <Features />
        <Generate />
        <Providers />
        <Genres />
        <Privacy />
        <Cta />
      </main>
      <Footer />
    </>
  );
}
