import type { Metadata } from 'next';
import Link from 'next/link';

import { AuthCard } from '@/components/AuthCard/AuthCard';
import { ForgotPasswordForm } from '@/components/ForgotPasswordForm/ForgotPasswordForm';

export const metadata: Metadata = { title: 'Reset your password' };

export default function ForgotPasswordPage() {
  return (
    <AuthCard title="Reset your password" footer={<Link href="/sign-in">Back to sign in</Link>}>
      <ForgotPasswordForm />
    </AuthCard>
  );
}
