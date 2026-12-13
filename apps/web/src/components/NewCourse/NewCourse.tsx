'use client';

import type { CreateCourseDto } from '@strainer/shared';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { CourseForm } from '@/components/CourseForm/CourseForm';
import { PageCard } from '@/components/PageCard/PageCard';
import { coursesApi } from '@/lib/api/courses';

/** Creating a course; the new course's page opens once it is saved. */
export function NewCourse() {
  const router = useRouter();

  async function create(data: CreateCourseDto) {
    const course = await coursesApi.create(data);
    // replace: going back should return to the list, not to an empty form for a saved course.
    router.replace(`/courses/${course.id}`);
  }

  return (
    <PageCard
      title="New course"
      backLink={
        <Link href="/">
          <ArrowLeft size={18} aria-hidden="true" />
          All courses
        </Link>
      }
    >
      <CourseForm submitLabel="Create course" onSubmit={create} />
    </PageCard>
  );
}
