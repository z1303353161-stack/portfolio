import { Route, Routes } from 'react-router'
import { SiteLayout } from '@/components/layout/SiteLayout'
import { ConfirmProvider, ToastProvider } from '@/context/FeedbackProvider'
import type { SiteData } from '@/context/site-data'
import { SiteDataProvider } from '@/context/SiteDataProvider'
import HomePage from '@/pages/HomePage'
import NotFoundPage from '@/pages/NotFoundPage'

export default function App({ initialData }: { initialData: SiteData }) {
  return (
    <SiteDataProvider initialData={initialData}>
      <ToastProvider>
        <ConfirmProvider>
          <Routes>
            <Route element={<SiteLayout />}>
              <Route index element={<HomePage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </ConfirmProvider>
      </ToastProvider>
    </SiteDataProvider>
  )
}
