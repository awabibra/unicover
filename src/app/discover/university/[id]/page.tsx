import { notFound, redirect } from 'next/navigation';
import { fetchServerCatalogUniversities } from '@/lib/supabase/catalog-server';
import UniversityDeepDiveClient from './UniversityDeepDiveClient';

type UniversityPageProps = {
  params: Promise<{ id: string }>;
};

export default async function UniversityPage({ params }: UniversityPageProps) {
  const { id } = await params;
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      id,
    )
  ) {
    notFound();
  }

  const universities = await fetchServerCatalogUniversities({ ids: [id] });
  const university = universities[0];

  if (!university) {
    notFound();
  }

  if (university.id !== id) {
    redirect(`/discover/university/${university.id}`);
  }

  return <UniversityDeepDiveClient university={university} />;
}
