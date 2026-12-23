/**
 * Surya Meds policies, copied from https://www.suryameds.com/policies/* (last updated 01/09/2026 there).
 * Keep in step with the website when a policy changes.
 */
import type { ComponentProps } from 'react';
import type Ionicons from '@expo/vector-icons/Ionicons';

import type { Tint } from '@/theme';

export type Policy = { slug: string; title: string; updated: string; icon: ComponentProps<typeof Ionicons>['name']; tint: Tint; sections: { heading: string; body: string }[] };

export const POLICIES: Policy[] = [
  {
    slug: 'terms',
    title: 'Terms & Conditions',
    updated: '01/09/2026',
    icon: 'document-text-outline',
    tint: 'teal',
    sections: [
      { heading: 'Acceptance of terms', body: 'By using Surya Meds, you agree to these terms. If you do not agree, please do not use the website.' },
      { heading: 'Eligibility', body: 'You must be 18 years or older and legally able to enter into contracts.' },
      { heading: 'Prescription medicines', body: 'Prescription medicines are dispensed only against a valid prescription reviewed by our pharmacist team.' },
      { heading: 'Pricing & availability', body: 'Prices and availability are subject to change. Orders are confirmed after price and stock verification.' },
      { heading: 'Limitation of liability', body: 'We are not liable for indirect or consequential damages beyond the amount paid for the order.' },
    ],
  },
  {
    slug: 'privacy',
    title: 'Privacy Policy',
    updated: '01/09/2026',
    icon: 'shield-checkmark-outline',
    tint: 'blue',
    sections: [
      { heading: 'Information we collect', body: 'Name, contact details, delivery address, order history and uploaded prescriptions.' },
      { heading: 'How we use your data', body: 'To process orders, verify prescriptions, communicate order updates and improve our services.' },
      { heading: 'Data security', body: 'We use encryption at rest and in transit. Prescriptions are stored with restricted role-based access.' },
      { heading: 'Your rights', body: 'You can request access, correction or deletion of your personal data at support@suryameds.com.' },
      { heading: 'Cookies', body: 'We use essential cookies for cart, session and analytics. You can control cookies via your browser settings.' },
    ],
  },
  {
    slug: 'shipping',
    title: 'Shipping Policy',
    updated: '01/09/2026',
    icon: 'car-outline',
    tint: 'green',
    sections: [
      { heading: 'Coverage', body: 'We deliver pan-India to all serviceable pincodes.' },
      { heading: 'Delivery time', body: 'Standard: 1-3 business days. Express (Bengaluru): 4 hours. Cold-chain: next morning.' },
      { heading: 'Delivery fees', body: 'Free above INR 499. Cold-chain and express shipments carry a small surcharge shown at checkout.' },
      { heading: 'Tracking', body: "You'll receive tracking updates via SMS and WhatsApp." },
    ],
  },
  {
    slug: 'returns',
    title: 'Return & Refund Policy',
    updated: '01/09/2026',
    icon: 'return-down-back-outline',
    tint: 'amber',
    sections: [
      { heading: 'About this policy', body: 'The Surya Meds website and application are owned by SURYA MEDS INDIA PRIVATE LIMITED and operated by our licensed retail pharmacy, which is the seller of all products ordered through Surya Meds.' },
      { heading: 'Shipping policy', body: 'Orders will be shipped and delivered within the time indicated at checkout, and in any case within 48 hours of order confirmation. Delivery times are estimates and may vary based on location, weather, traffic and product availability.' },
      { heading: 'Returns and exchanges', body: 'In keeping with pharmacy regulations, medicines and healthcare products once dispensed cannot be returned, replaced or exchanged, including on grounds of change of mind. Exceptions may apply where the item delivered is damaged, defective, expired or different from what was ordered, as described below.' },
      { heading: 'Damaged, defective or incorrect items', body: 'Please report damaged or defective items to our Customer Service team within 2 days of receipt, with photographs of the item and its packaging. If an item is missing, report it within 12 hours of delivery. If a product is not as shown on the website or does not meet your expectations, notify us within 2 days so our team can review it.' },
      { heading: 'Warranty products', body: 'For products covered by a manufacturer warranty, please refer the issue to the manufacturer in accordance with its warranty terms.' },
      { heading: 'Refund processing', body: 'Approved refunds will be initiated within 48 hours of approval and credited to the original payment method within 6-8 business days. For cash-on-delivery orders, the refund will be made to the bank account or UPI ID provided to our Customer Service team. If a refund is given without collection, you are responsible for safe disposal.' },
    ],
  },
  {
    slug: 'cancellation',
    title: 'Cancellation Policy',
    updated: '01/09/2026',
    icon: 'close-circle-outline',
    tint: 'rose',
    sections: [
      { heading: 'Cancellation timeframe', body: 'You may cancel an order from within the app or by contacting our Customer Service team at any time before we have packed the order. Once the order has been packed and handed over for delivery, the cancellation request may not be entertained.' },
      { heading: 'Cancellations by Surya Meds', body: 'We may cancel an order in full or in part if a product is unavailable, a prescription cannot be verified, for safety or regulatory reasons, or where we suspect fraud or misuse. Any amount paid for a cancelled item will be refunded in full.' },
      { heading: 'Prescription verification', body: 'If our pharmacist is unable to verify your prescription, or a prescription medicine is ordered without a valid prescription, the order or affected item will be cancelled and any amount paid for it will be refunded in full.' },
      { heading: 'Verification and misuse', body: 'All cancellation, return and refund requests are subject to verification, including review of photographs, order history and delivery records. We may decline incomplete or unverifiable requests and may limit or suspend return privileges where there is a pattern of excessive or fraudulent requests.' },
    ],
  },
  {
    slug: 'prescription',
    title: 'Prescription Policy',
    updated: '01/09/2026',
    icon: 'medkit-outline',
    tint: 'violet',
    sections: [
      { heading: 'Valid prescription', body: "Prescriptions must include doctor's name, registration number, patient details and be within the last 6 months." },
      { heading: 'Review process', body: 'Our licensed pharmacists verify every prescription before dispatch.' },
      { heading: 'Substitution', body: 'Same-composition substitutes may be suggested and require your explicit consent before dispatch.' },
      { heading: 'Storage & retention', body: 'Prescriptions are stored securely with restricted access and retained per applicable regulations.' },
    ],
  },
];

export const policyBySlug = (slug: string | undefined) => POLICIES.find((p) => p.slug === slug);
