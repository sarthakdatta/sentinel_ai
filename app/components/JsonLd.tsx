export function OrganizationJsonLd() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Sentinel',
    url: 'https://sentinel-agency.com',
    logo: 'https://sentinel-agency.com/icon.svg',
    description:
      'Automated lawsuit-risk scanner for SaaS websites. Find ADA violations, GDPR privacy leaks, and regulatory gaps before lawyers do.',
    email: 'sentinelservice00@gmail.com',
    sameAs: [],
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  )
}

export function WebsiteJsonLd() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Sentinel',
    url: 'https://sentinel-agency.com',
    description:
      'Automated lawsuit-risk scanner for SaaS websites. Find ADA violations, GDPR privacy leaks, and regulatory gaps before lawyers do.',
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: 'https://sentinel-agency.com/register?url={search_term_string}',
      },
      'query-input': 'required name=search_term_string',
    },
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  )
}

export function SoftwareApplicationJsonLd() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Sentinel',
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    url: 'https://sentinel-agency.com',
    description:
      'Lawsuit-risk scanner for SaaS websites. Scans for ADA violations, GDPR privacy leaks, CCPA gaps, and 35+ regulatory risks.',
    offers: [
      {
        '@type': 'Offer',
        name: 'Free Scan',
        price: '0',
        priceCurrency: 'USD',
        description: 'One-time lawsuit-risk scan for your SaaS website',
      },
      {
        '@type': 'Offer',
        name: 'Basic',
        price: '29.99',
        priceCurrency: 'USD',
        priceSpecification: {
          '@type': 'UnitPriceSpecification',
          price: '29.99',
          priceCurrency: 'USD',
          billingDuration: 'P1M',
        },
        description: '2 scans per month, up to 50 pages, ADA/WCAG detection',
      },
      {
        '@type': 'Offer',
        name: 'Pro',
        price: '79.99',
        priceCurrency: 'USD',
        priceSpecification: {
          '@type': 'UnitPriceSpecification',
          price: '79.99',
          priceCurrency: 'USD',
          billingDuration: 'P1M',
        },
        description: 'Weekly scans, up to 200 pages, ADA + GDPR + CCPA detection',
      },
      {
        '@type': 'Offer',
        name: 'Agency',
        price: '199',
        priceCurrency: 'USD',
        priceSpecification: {
          '@type': 'UnitPriceSpecification',
          price: '199',
          priceCurrency: 'USD',
          billingDuration: 'P1M',
        },
        description: '10 scans per month, up to 500 pages, monitor up to 10 websites',
      },
    ],
    featureList: [
      'ADA/WCAG accessibility violation detection',
      'GDPR compliance scanning',
      'CCPA privacy law compliance',
      'CalOPPA cookie consent checking',
      'Estimated lawsuit liability costs',
      'Developer-friendly fix instructions',
      'Continuous monitoring and alerts',
      'Exportable legal risk reports',
    ],
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  )
}

export function FAQJsonLd() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'How is Sentinel different from a compliance checklist?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Sentinel focuses on lawsuit risk, not just compliance. Every finding shows estimated legal costs ($5k-$500k) and real-world liability exposure. Built specifically for SaaS companies facing demand letters.',
        },
      },
      {
        '@type': 'Question',
        name: 'What lawsuit risks does Sentinel detect?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'ADA violations (accessibility), GDPR privacy leaks, CCPA violations, cookie consent issues, CalOPPA gaps, and 30+ other regulations that commonly trigger lawsuits against SaaS companies.',
        },
      },
      {
        '@type': 'Question',
        name: 'How accurate are the liability estimates?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Based on settlement data from real lawsuits against SaaS companies. Actual costs vary by company size, jurisdiction, and case specifics. Our estimates show typical ranges, not legal advice.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I use Sentinel instead of a lawyer?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: "No. Sentinel identifies technical risks and estimates liability, but doesn't provide legal advice. Use it to catch issues early and have informed conversations with your attorney.",
        },
      },
      {
        '@type': 'Question',
        name: 'How long does a scan take?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: "Most SaaS sites scan in 2-3 minutes. Larger sites with 100+ pages may take 5-10 minutes. You'll get an email when your lawsuit-risk report is ready.",
        },
      },
      {
        '@type': 'Question',
        name: 'What happens if I find high-risk issues?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'You get developer-friendly fix instructions for every risk. Most issues resolve in hours. For high-liability risks ($100k+), we recommend consulting an attorney while fixing.',
        },
      },
    ],
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  )
}
