import Image from 'next/image'

export default function AboutMe() {
  return (
    <section
      id="about-me"
      className="photo-about"
      aria-labelledby="about-title"
    >
      <div className="photo-about-inner">
        <Image
          src="/about-me.jpg"
          alt="Portrait of the photographer"
          width={370}
          height={555}
          sizes="(max-width: 650px) 68vw, 250px"
          className="photo-about-portrait"
        />
        <div>
          <p className="photo-eyebrow">Behind the camera</p>
          <h2 id="about-title" className="photo-heading">
            Hiya! I&apos;m Kevin
          </h2>
          <p>
            Sydney-based photographer specialising in capturing pre-weddings,
            graduations, events, and the breathtaking landscapes that I fell in
            love with growing up in Indonesia.
          </p>
          <p>
            I&apos;m passionate about making sure that each of my clients gets
            the best service and the best images possible. I always take the
            time to listen to what you want and to get to know you before your
            big day. My goal is to make sure that you have a stress-free moment
            and that your photos reflect your unique story.
          </p>
          <p>
            If you&apos;re looking for someone who&apos;s shooting style is
            candid, fun, and artistic, I&apos;d love to chat!
          </p>
          <a className="photo-inline-link" href="#contact">
            Tell me about your graduation
          </a>
        </div>
      </div>
    </section>
  )
}
