'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { Card, CardContent, Button, Badge, Input, Spinner, Separator } from '@/components/ui';
import { FileText, Upload, Trash2, Download, File, Image, Film, Search } from 'lucide-react';
import toast from 'react-hot-toast';

interface Material {
  _id: string;
  title: string;
  type: string;
  fileUrl?: string;
  classId: string;
  createdAt: string;
}

export default function MaterialsPage() {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    loadMaterials();
  }, []);

  const loadMaterials = async () => {
    try {
      const { data } = await api.get('/api/classes/materials');
      setMaterials(data.data || []);
    } catch {
      setMaterials([]);
    } finally {
      setLoading(false);
    }
  };

  const typeIcon = (type: string) => {
    switch (type) {
      case 'document': case 'pdf': return <FileText className="h-5 w-5 text-brand-600" />;
      case 'image': return <Image className="h-5 w-5 text-success-600" />;
      case 'video': return <Film className="h-5 w-5 text-danger-600" />;
      default: return <File className="h-5 w-5 text-surface-500" />;
    }
  };

  const filtered = materials.filter((m) =>
    m.title.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-heading-2 text-surface-950">Materials</h1>
          <p className="text-body-sm text-surface-500 mt-1">Manage class materials and resources</p>
        </div>
      </div>

      <Input
        placeholder="Search materials..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        leftIcon={<Search className="h-4 w-4" />}
      />

      {loading ? (
        <div className="flex justify-center py-16"><Spinner /></div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <FileText className="h-12 w-12 text-surface-300 mx-auto mb-4" />
            <h3 className="text-heading-4 text-surface-700 mb-1">No materials found</h3>
            <p className="text-body-sm text-surface-500">Materials uploaded to classes will appear here.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((material) => (
            <Card key={material._id} className="hover:shadow-elevated transition-shadow">
              <CardContent className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-surface-100">
                    {typeIcon(material.type)}
                  </div>
                  <div>
                    <p className="text-body-sm font-medium text-surface-900">{material.title}</p>
                    <p className="text-caption text-surface-500">
                      {material.type} · {new Date(material.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                {material.fileUrl && (
                  <a href={material.fileUrl} target="_blank" rel="noopener noreferrer">
                    <Button variant="ghost" size="sm">
                      <Download className="h-4 w-4" />
                    </Button>
                  </a>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
