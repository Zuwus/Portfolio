import Intro from './components/Intro.jsx'
import Navbar from './components/Navbar.jsx'
import Hero from './components/Hero.jsx'
import About from './components/About.jsx'
import Skills from './components/Skills.jsx'
import Projects from './components/Projects.jsx'
import Contact from './components/Contact.jsx'
import Footer from './components/Footer.jsx'
import LivingNetwork from './components/LivingNetwork.jsx'
import { VinylAudioProvider } from './components/VinylAudioContext.jsx'
import Photography from './components/Photography.jsx'

// App assembles the whole page from section components, in reading order.
// <Intro /> manages everything about the opening animation by itself:
// it covers the page, then removes itself (renders nothing) when it finishes.
// The Footer sits OUTSIDE <main>: <main> holds the page's content, while the
// footer is its own landmark that screen readers can jump to.
function App() {
  return (
    <VinylAudioProvider>
      <LivingNetwork />
      <Intro />
      <a className="skip-link" href="#main">Skip to content</a>
      <Navbar />
      <main id="main">
        <Hero />
        <About />
        <Skills />
        <Projects />
        <Photography />
        <Contact />
      </main>
      <Footer />
    </VinylAudioProvider>
  )
}

export default App
