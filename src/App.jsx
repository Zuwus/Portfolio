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

// App assembles the whole page from section components.
function App() {
  return (
    <VinylAudioProvider>
      <LivingNetwork />
      <Intro />
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Navbar />
      <main id="main">
        <Hero />
        <About />
        <Skills />
        <Projects />
        <Contact />
      </main>
      <Footer />
    </VinylAudioProvider>
  )
}
export default App