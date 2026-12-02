export default function Footer() {
  return (
    <footer className="photo-footer">
      <div className="photo-footer-inner">
        <div>
          <p className="photo-footer-name">Kevin Sutandi</p>
          <p>Sydney graduation photography</p>
        </div>
        <nav aria-label="Footer" className="photo-footer-links">
          <a href="#curated-gallery">Work</a>
          <a href="#about-me">About</a>
          <a href="#contact">Enquire</a>
          <a href="https://instagram.com/kevinesutandi">Instagram</a>
        </nav>
        <p className="photo-footer-copyright">
          © {new Date().getFullYear()} Kevin Sutandi Photography
        </p>
      </div>
    </footer>
  )
}
