import React from 'react';
import type { Metadata } from 'next';
import PlayrCmsStaticPage, { getPlayrStaticMetadata } from '@/components/cms/PlayrCmsStaticPage';

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return getPlayrStaticMetadata('terms', 'Terms of Service');
}

const FALLBACK_SECTIONS = [
  {
    title: 'Acceptance of Terms',
    content: [
      'By accessing or purchasing from playr.in, you agree to these Terms of Service and our Privacy Policy.',
      'If you do not agree, please do not use our services.',
      'We reserve the right to update these terms at any time. Continued use after updates constitutes acceptance.',
    ],
  },
  {
    title: 'Account Responsibilities',
    content: [
      'You must be 18 years or older to create an account and make purchases.',
      'You are responsible for maintaining the confidentiality of your account credentials.',
      'You agree to provide accurate and current information when creating your account.',
      'You must notify us immediately of any unauthorized access to your account.',
    ],
  },
  {
    title: 'Orders & Payment',
    content: [
      'All prices are in Indian Rupees (INR) inclusive of applicable taxes.',
      'We reserve the right to cancel orders due to pricing errors, stock availability, or suspected fraud.',
      'Payment must be made at the time of order. We accept major credit/debit cards, UPI, net banking, and wallets.',
      'All transactions are secured with SSL encryption through PCI-DSS compliant payment gateways.',
    ],
  },
  {
    title: 'Shipping & Delivery',
    content: [
      'Estimated delivery timelines are provided in good faith but are not guaranteed.',
      'Risk of loss and title transfer to you upon delivery by our carrier.',
      'We are not liable for delays caused by carrier failures, natural disasters, or government restrictions.',
      'Incorrect delivery address provided by the customer is not our responsibility.',
    ],
  },
  {
    title: 'Returns & Refunds',
    content: [
      'Returns are subject to our Returns Policy available at playr.in/pages/returns.',
      'Refunds will be processed to the original payment method within 5–7 business days of receiving the return.',
      'We reserve the right to refuse returns that do not comply with our return eligibility criteria.',
    ],
  },
];

export default async function TermsPage({
  searchParams,
}: {
  searchParams?: Promise<{ preview?: string; token?: string }>;
}) {
  return (
    <PlayrCmsStaticPage
      slug="terms"
      eyebrow="Legal"
      defaultTitle="Terms of Service"
      defaultSubtitle="Last updated: June 2026. Please read these terms carefully before using playr.in or making a purchase."
      fallbackSections={FALLBACK_SECTIONS}
      searchParams={searchParams}
    />
  );
}
