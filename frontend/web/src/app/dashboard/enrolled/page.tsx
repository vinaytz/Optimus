'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import { Card, CardContent, Badge, Spinner, Button } from '@/components/ui';
import { GraduationCap, Calendar, Users, ArrowRight } from 'lucide-react';
import type { ClassItem } from '@/types';

export default function EnrolledPage() {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadEnrolled();
  }, []);

  const loadEnrolled = async () => {
    try {
      const { data } = await api.get('/api/classes/enrollments/my');
      setClasses(data.data || []);
    } catch {
      setClasses([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-heading-2 text-surface-950">My Enrollments</h1>
        <p className="text-body-sm text-surface-500 mt-1">Classes you&apos;re currently enrolled in</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Spinner /></div>
      ) : classes.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <GraduationCap className="h-12 w-12 text-surface-300 mx-auto mb-4" />
            <h3 className="text-heading-4 text-surface-700 mb-1">No enrollments yet</h3>
            <p className="text-body-sm text-surface-500 mb-6">Browse available classes to get started.</p>
            <Link href="/dashboard/classes">
              <Button variant="outline">Browse Classes</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {classes.map((cls) => (
            <Link key={cls.id} href={`/dashboard/classes/${cls.id}`}>
              <Card className="group hover:shadow-elevated hover:border-surface-300 transition-all duration-200 h-full">
                <div className="h-32 rounded-t-xl bg-gradient-to-br from-brand-50 to-brand-100 flex items-center justify-center">
                  <GraduationCap className="h-8 w-8 text-brand-300" />
                </div>
                <CardContent className="p-5">
                  <h3 className="text-body font-semibold text-surface-900 group-hover:text-brand-600 transition-colors line-clamp-1">{cls.title}</h3>
                  {cls.subject && <p className="text-caption text-surface-500 mt-1">{cls.subject}</p>}
                  <div className="flex items-center gap-4 text-caption text-surface-400 mt-3">
                    <span className="flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" /> {cls.stats?.enrolledCount || 0} students
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" /> {cls.stats?.sessionsCompleted || 0} done
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
