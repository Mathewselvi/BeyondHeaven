import SEO from '../components/SEO';

const PrivacyPolicy = () => {
    return (
        <div className="pt-32 pb-20 min-h-screen bg-slate-50">
            <SEO
                title="Privacy Policy"
                description="How Beyond Heaven, Munnar collects, uses and protects the details you share with us through our website, Instagram, Facebook and ads."
                path="/privacy-policy"
                breadcrumbs={[{ name: 'Privacy Policy', path: '/privacy-policy' }]}
            />

            <div className="container-custom max-w-4xl mx-auto">
                <h1 className="text-4xl text-secondary mb-2 font-serif">Privacy Policy</h1>
                <p className="text-gray-500 mb-12">Last updated: November 2026</p>

                <div className="space-y-12">
                    <section className="bg-white p-8 rounded-xl shadow-sm border border-gray-100">
                        <h2 className="text-2xl text-secondary mb-6 font-serif border-b border-gray-100 pb-2">Who we are</h2>
                        <p className="text-gray-600 leading-relaxed">
                            Beyond Heaven (&ldquo;we&rdquo;, &ldquo;us&rdquo;) is a resort at Ottamaram, Munnar &ndash; Bison Valley Road, Munnar, Kerala 685565.
                            This policy explains how we handle the information you share with us through this website, Instagram, Facebook and our ads.
                        </p>
                    </section>

                    <section className="bg-white p-8 rounded-xl shadow-sm border border-gray-100">
                        <h2 className="text-2xl text-secondary mb-6 font-serif border-b border-gray-100 pb-2">What we collect</h2>
                        <ul className="space-y-3 text-gray-600 list-disc pl-5">
                            <li>Your name and your Instagram or Facebook username.</li>
                            <li>Your phone number or email address, if you share them.</li>
                            <li>The type of stay you are interested in, your check-in and check-out dates and the number of guests.</li>
                            <li>Any other details you choose to send us in messages, booking requests or the contact form.</li>
                        </ul>
                    </section>

                    <section className="bg-white p-8 rounded-xl shadow-sm border border-gray-100">
                        <h2 className="text-2xl text-secondary mb-6 font-serif border-b border-gray-100 pb-2">How we use it</h2>
                        <p className="text-gray-600 leading-relaxed">
                            We use your information only to reply to your enquiry, check availability, send you rates and room options, and manage your booking.
                        </p>
                    </section>

                    <section className="bg-white p-8 rounded-xl shadow-sm border border-gray-100">
                        <h2 className="text-2xl text-secondary mb-6 font-serif border-b border-gray-100 pb-2">Sharing and storage</h2>
                        <ul className="space-y-3 text-gray-600 list-disc pl-5">
                            <li>We never sell your information.</li>
                            <li>We share it only where needed to complete your booking, or when required by law.</li>
                            <li>Enquiry details are kept for up to 12 months. Booking records are kept for as long as the law requires.</li>
                        </ul>
                    </section>

                    <section className="bg-white p-8 rounded-xl shadow-sm border border-gray-100">
                        <h2 className="text-2xl text-secondary mb-6 font-serif border-b border-gray-100 pb-2">Your choices</h2>
                        <p className="text-gray-600 leading-relaxed">
                            You can ask us at any time to see, correct or delete your information. Contact us at{' '}
                            <a href="mailto:thebeyondheaven@gmail.com" className="text-primary underline hover:text-secondary">thebeyondheaven@gmail.com</a>,{' '}
                            call <a href="tel:+919633035175" className="text-primary underline hover:text-secondary">+91 96330 35175</a>,{' '}
                            or message us on Instagram{' '}
                            <a href="https://www.instagram.com/__beyond.heaven__/" target="_blank" rel="noopener noreferrer" className="text-primary underline hover:text-secondary">@__beyond.heaven__</a>.
                        </p>
                    </section>

                    <section className="bg-white p-8 rounded-xl shadow-sm border border-gray-100">
                        <h2 className="text-2xl text-secondary mb-6 font-serif border-b border-gray-100 pb-2">Changes to this policy</h2>
                        <p className="text-gray-600 leading-relaxed">
                            We may update this policy from time to time. The latest version is always on this page.
                        </p>
                    </section>
                </div>
            </div>
        </div>
    );
};

export default PrivacyPolicy;
