import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'

const steps = [
  {
    title: 'Fill in your details',
    desc: 'Enter your name, email, WhatsApp number, date of birth and choose your batch type.',
  },
  {
    title: 'Pay the fee via UPI',
    desc: 'Scan the QR code with any UPI app and pay the test series fee shown for your batch.',
  },
  {
    title: 'Upload payment proof',
    desc: 'Enter the UPI transaction number and upload a screenshot of your payment.',
  },
  {
    title: 'Get your confirmation',
    desc: 'Once your payment is verified, we will email you the confirmation and test series details.',
  },
]

export default function TestSeriesStepsSection() {
  return (
    <section className="bg-brand-cream">
      <div className="max-w-7xl 3xl:max-w-[1600px] 4xl:max-w-[1920px] 5xl:max-w-[2240px] 6xl:max-w-[2560px] 7xl:max-w-[2880px] mx-auto px-6 py-20 md:py-28">
        <h2 className="font-serif text-3xl md:text-4xl text-brand-ink text-center mb-3">
          How to Apply for the Test Series
        </h2>
        <p className="text-brand-muted text-center mb-14">Four simple steps to register.</p>
        <ol className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {steps.map(({ title, desc }, i) => (
            <li key={title} className="bg-white border border-brand-border rounded-xl p-6">
              <div className="w-11 h-11 rounded-full bg-brand-rust text-white font-serif text-lg flex items-center justify-center mb-4">
                {i + 1}
              </div>
              <h3 className="font-semibold text-brand-ink mb-2">{title}</h3>
              <p className="text-sm text-brand-muted leading-relaxed">{desc}</p>
            </li>
          ))}
        </ol>
        <div className="text-center mt-12">
          <Link
            to="/test-series"
            className="inline-flex items-center gap-2 bg-brand-rust text-white px-6 py-3.5 rounded-lg text-sm font-semibold border border-brand-rust hover:bg-brand-rustDark transition-colors"
          >
            Apply for Test Series <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  )
}
