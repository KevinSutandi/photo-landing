import ContactHeader from './contact/ContactHeader'
import ContactForm from './contact/ContactForm'
import ContactInfo from './contact/ContactInfo'
import SocialMedia from './contact/SocialMedia'

export default function Contact() {
  return (
    <section
      id="contact"
      className="photo-contact"
      aria-labelledby="contact-title"
    >
      <div className="container mx-auto max-w-6xl">
        <ContactHeader />

        <div className="grid items-start gap-16 lg:grid-cols-2">
          <ContactForm />

          <div className="animate-reveal-right flex h-full flex-col justify-between gap-y-10">
            <ContactInfo />
            <SocialMedia />
          </div>
        </div>
      </div>
    </section>
  )
}
