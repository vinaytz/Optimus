'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { RoleGuard } from '@/components/auth/role-guard';
import { Card, CardContent, CardHeader, CardTitle, Button, Input, Separator } from '@/components/ui';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import toast from 'react-hot-toast';

export default function CreateClassPage() {
  return (
    <RoleGuard allowedRoles={['teacher']}>
      <CreateClassPageContent />
    </RoleGuard>
  );
}

function CreateClassPageContent() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    subject: '',
    category: '',
    maxStudents: '30',
    isPublic: true,
    enableChat: true,
    enableWhiteboard: true,
    startTime: '09:00',
    endTime: '10:00',
  });

  const update = (field: string, value: string | boolean) => setForm((f) => ({ ...f, [field]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/api/classes/classes', {
        title: form.title,
        description: form.description,
        subject: form.subject,
        category: form.category,
        schedule: {
          startDate: new Date().toISOString(),
          daysOfWeek: [1, 2, 3, 4, 5],
          startTime: form.startTime,
          endTime: form.endTime,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        },
        settings: {
          maxStudents: parseInt(form.maxStudents),
          isPublic: form.isPublic,
          enableChat: form.enableChat,
          enableWhiteboard: form.enableWhiteboard,
        },
      });
      toast.success('Class created!');
      router.push('/dashboard/classes');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to create class');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/classes" className="rounded-lg p-2 hover:bg-surface-100 transition-colors">
          <ArrowLeft className="h-5 w-5 text-surface-600" />
        </Link>
        <div>
          <h1 className="text-heading-2 text-surface-950">Create a new class</h1>
          <p className="text-body-sm text-surface-500 mt-0.5">Fill in the details to set up your class</p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>Class Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <Input label="Class Title" placeholder="e.g. Advanced Mathematics" value={form.title} onChange={(e) => update('title', e.target.value)} required autoFocus />
            <Input label="Subject" placeholder="e.g. Mathematics" value={form.subject} onChange={(e) => update('subject', e.target.value)} />
            <Input label="Category" placeholder="e.g. Science, Arts" value={form.category} onChange={(e) => update('category', e.target.value)} />
            <div>
              <label className="block text-body-sm font-medium text-surface-700 mb-1.5">Description</label>
              <textarea
                className="flex w-full rounded-lg border border-surface-300 bg-surface-0 px-3 py-2.5 text-body-sm text-surface-900 placeholder:text-surface-400 focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500 hover:border-surface-400 transition-colors min-h-[100px] resize-y"
                placeholder="Brief description of the class..."
                value={form.description}
                onChange={(e) => update('description', e.target.value)}
              />
            </div>

            <Separator />

            <div className="grid grid-cols-2 gap-4">
              <Input label="Start Time" type="time" value={form.startTime} onChange={(e) => update('startTime', e.target.value)} />
              <Input label="End Time" type="time" value={form.endTime} onChange={(e) => update('endTime', e.target.value)} />
            </div>

            <Input label="Max Students" type="number" min="1" max="500" value={form.maxStudents} onChange={(e) => update('maxStudents', e.target.value)} />

            <Separator />

            {/* Toggle options */}
            <div className="space-y-3">
              {[
                { key: 'isPublic', label: 'Public class', desc: 'Anyone can find and enroll' },
                { key: 'enableChat', label: 'Enable chat', desc: 'Real-time messaging during sessions' },
                { key: 'enableWhiteboard', label: 'Enable whiteboard', desc: 'Collaborative drawing board' },
              ].map((opt) => (
                <div key={opt.key} className="flex items-center justify-between rounded-lg border border-surface-200 p-3.5">
                  <div>
                    <p className="text-body-sm font-medium text-surface-900">{opt.label}</p>
                    <p className="text-caption text-surface-500">{opt.desc}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={form[opt.key as keyof typeof form] as boolean}
                    onClick={() => update(opt.key, !(form[opt.key as keyof typeof form]))}
                    className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                      form[opt.key as keyof typeof form] ? 'bg-brand-600' : 'bg-surface-300'
                    }`}
                  >
                    <span className={`block h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                      form[opt.key as keyof typeof form] ? 'translate-x-[22px]' : 'translate-x-[2px]'
                    } mt-[2px]`} />
                  </button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-3 mt-6">
          <Link href="/dashboard/classes">
            <Button variant="outline" type="button">Cancel</Button>
          </Link>
          <Button type="submit" loading={loading}>Create Class</Button>
        </div>
      </form>
    </div>
  );
}
