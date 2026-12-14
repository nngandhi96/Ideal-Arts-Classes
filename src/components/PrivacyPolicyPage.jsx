import React from 'react';
import { ShieldCheck, ArrowLeft } from 'lucide-react';

export function PrivacyPolicyPage() {
  return (
    <div style={{
      minHeight: '100vh',
      background: '#0F172A',
      color: '#E2E8F0',
      fontFamily: 'var(--font-sans)',
      padding: '24px 16px'
    }}>
      <div style={{
        maxWidth: 720,
        margin: '0 auto',
        background: '#1E293B',
        borderRadius: 20,
        padding: '28px 24px',
        border: '1px solid rgba(255,255,255,0.1)',
        boxShadow: '0 20px 40px rgba(0,0,0,0.4)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ShieldCheck size={24} color="#2DD4BF" />
            <h1 style={{ fontSize: 20, fontWeight: 800, margin: 0, color: '#FFFFFF' }}>
              Privacy Policy — Ideal Arts Classes
            </h1>
          </div>
          <a
            href="/"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              color: '#2DD4BF',
              fontSize: 12,
              fontWeight: 700,
              textDecoration: 'none'
            }}
          >
            <ArrowLeft size={14} />
            <span>Back to App</span>
          </a>
        </div>

        <p style={{ fontSize: 12, color: '#94A3B8', marginBottom: 20 }}>
          Last Updated: December 2026 • Website: https://www.idealartsclasses.com
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, fontSize: 13, lineHeight: 1.7 }}>
          <section>
            <h2 style={{ fontSize: 15, fontWeight: 700, color: '#FFFFFF', marginBottom: 6 }}>1. Information We Collect</h2>
            <p>
              Ideal Arts Classes collects basic student profile information (such as your name, email address, phone number, and selected class 8th–12th) solely to provide educational content, live classes, study notes, and OMR test series.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: 15, fontWeight: 700, color: '#FFFFFF', marginBottom: 6 }}>2. How We Use Information</h2>
            <p>
              Your information is used to personalize your syllabus, save test scores, enable Google/Email authentication via Supabase, and deliver important exam notifications. We never sell or rent student data to third parties.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: 15, fontWeight: 700, color: '#FFFFFF', marginBottom: 6 }}>3. Data Security & Third-Party Services</h2>
            <p>
              Authentication and database storage are powered securely by Supabase over HTTPS encryption. Uploaded study PDFs and announcements are stored in secured cloud storage for student access.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: 15, fontWeight: 700, color: '#FFFFFF', marginBottom: 6 }}>4. Account Deletion & Contact</h2>
            <p>
              Students or parents may request account or data deletion at any time by contacting Ideal Arts Classes support at{' '}
              <strong style={{ color: '#2DD4BF' }}>support@idealartsclasses.com</strong>.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
