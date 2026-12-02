import { ContactForm } from '@/components/contact/ContactForm'
import { ContactLinks } from '@/components/contact/ContactLinks'
import { Container } from '@/components/ui/Container'
import { SectionHeading } from '@/components/ui/SectionHeading'

export function ContactSection() {
  return (
    <section id="contact" aria-labelledby="contact-title" className="py-16 sm:py-24">
      <Container className="grid grid-cols-1 gap-12 lg:grid-cols-[1fr_1.25fr] lg:gap-16">
        <div>
          <SectionHeading
            id="contact-title"
            title="联系我"
            description="对项目或笔记有疑问，或者想一起交流学习，都欢迎留言。"
          />
          <ContactLinks className="mt-8" />
        </div>
        <ContactForm />
      </Container>
    </section>
  )
}
