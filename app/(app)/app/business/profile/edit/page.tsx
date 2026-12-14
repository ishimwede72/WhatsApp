import { requireUser } from '@/lib/auth/session'
import { getBusinessProfile } from '@/lib/services/business'
import { Page, Note } from '@/components/layout/page'
import { BusinessProfileForm } from '@/components/business/business-profile-form'

export const metadata = { title: 'Edit business profile' }
export const dynamic = 'force-dynamic'

export default async function EditBusinessProfilePage() {
  const auth = await requireUser('/app/business/profile/edit')
  const profile = await getBusinessProfile(auth.userId)
  return (
    <Page title="Business profile" description="Name, contacts and category" back={{ href: '/app/business/profile', label: 'business profile' }}>
      <div className="space-y-4">
        <BusinessProfileForm
          initial={{
            name: profile?.name ?? '',
            category: profile?.category ?? '',
            description: profile?.description ?? '',
            address: profile?.address ?? '',
            website: profile?.website ?? '',
            email: profile?.email ?? '',
            phone: profile?.phone ?? '',
          }}
        />
        <Note>Saving marks your account as a business account. Your personal name remains unchanged.</Note>
      </div>
    </Page>
  )
}
