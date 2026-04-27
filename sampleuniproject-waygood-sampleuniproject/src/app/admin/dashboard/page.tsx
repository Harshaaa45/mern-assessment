'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import { Upload, FileText, Building2, CheckCircle, Download, BookOpen, LogOut } from 'lucide-react';

const API_BASE = 'http://localhost:8000';

function UploadCard({ title, description, onUpload, onDownloadTemplate }: {
  title: string;
  description: string;
  onUpload: (file: File) => Promise<void>;
  onDownloadTemplate?: () => void;
}) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const { toast } = useToast();

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      const file = event.target.files[0];
      if (file.type === 'text/csv' || file.name.endsWith('.csv')) {
        setSelectedFile(file);
      } else {
        toast({ variant: 'destructive', title: 'Invalid File Type', description: 'Please select a .csv file.' });
        setSelectedFile(null);
      }
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    setIsUploading(true);
    try {
      await onUpload(selectedFile);
      setSelectedFile(null);
      const fileInput = document.getElementById(`file-upload-${title}`) as HTMLInputElement;
      if (fileInput) fileInput.value = '';
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-start gap-4">
          <div>
            <CardTitle className="flex items-center gap-2 font-headline text-2xl">
              {title === 'Universities' ? <Building2 className="text-accent" /> : <FileText className="text-accent" />}
              {title} Data
            </CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
          {onDownloadTemplate && (
            <Button variant="outline" size="sm" onClick={onDownloadTemplate}>
              <Download className="mr-2 h-4 w-4" /> Template
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <Input id={`file-upload-${title}`} type="file" accept=".csv"
          onChange={handleFileChange} disabled={isUploading}
          className="file:text-primary file:font-semibold" />
        {selectedFile && <p className="text-sm text-muted-foreground">Selected: {selectedFile.name}</p>}
        <Button onClick={handleUpload} disabled={!selectedFile || isUploading} className="w-full">
          {isUploading ? 'Uploading...' : <><Upload className="mr-2 h-4 w-4" /> Upload CSV</>}
        </Button>
      </CardContent>
    </Card>
  );
}

// Client-side caching for course listings:
// - Stores fetched courses in localStorage with a timestamp
// - On next load, checks cache age (5 min TTL) before hitting the API
// - Benefits: faster page loads, reduced API calls, works on slow connections
// - Cache is invalidated after a new CSV upload to ensure fresh data
function CourseList({ token }: { token: string }) {
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const CACHE_KEY = 'admin_courses_cache';
    const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        const { data, timestamp } = JSON.parse(cached);
        if (Date.now() - timestamp < CACHE_TTL) {
          setCourses(data);
          setLoading(false);
          return;
        }
      }
    } catch (_) {}

    axios.get(`${API_BASE}/api/courses`, {
      headers: { Authorization: `Bearer ${token}` },
    }).then(res => {
      const data = res.data.courses || res.data;
      setCourses(Array.isArray(data) ? data : []);
      localStorage.setItem(CACHE_KEY, JSON.stringify({ data, timestamp: Date.now() }));
    }).catch(console.error)
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) return <p className="text-muted-foreground py-4">Loading courses...</p>;
  if (courses.length === 0) return (
    <p className="text-muted-foreground py-4">No courses in database yet. Upload a CSV above to get started.</p>
  );

  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-sm">
        <thead className="bg-muted">
          <tr>
            <th className="px-4 py-3 text-left font-semibold">Title</th>
            <th className="px-4 py-3 text-left font-semibold">Category</th>
            <th className="px-4 py-3 text-left font-semibold">Instructor</th>
            <th className="px-4 py-3 text-left font-semibold">Duration</th>
          </tr>
        </thead>
        <tbody>
          {courses.map((c, i) => (
            <tr key={c._id || i} className="border-t hover:bg-muted/50 transition-colors">
              <td className="px-4 py-3 font-medium">{c.title || c.courseName || '—'}</td>
              <td className="px-4 py-3 text-muted-foreground">{c.category || c.disciplineMajor || '—'}</td>
              <td className="px-4 py-3 text-muted-foreground">{c.instructor || c.professorName || '—'}</td>
              <td className="px-4 py-3 text-muted-foreground">{c.duration || (c.durationMonths ? `${c.durationMonths} mo` : '—')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function AdminDashboardPage() {
  const { toast } = useToast();
  const { token, logout, isLoggedIn } = useAuth();
  const router = useRouter();

  // Auth guard: redirect to login if not authenticated
  useEffect(() => {
    if (!isLoggedIn) router.push('/admin/login');
  }, [isLoggedIn, router]);

  const handleCourseUpload = async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await axios.post(`${API_BASE}/api/courses/upload`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
      });
      // Invalidate client-side cache after upload so next fetch is fresh
      localStorage.removeItem('admin_courses_cache');
      toast({
        title: <div className="flex items-center gap-2"><CheckCircle className="text-green-500" /> Success</div> as any,
        description: `${res.data.count || 'All'} courses uploaded from "${file.name}".`,
      });
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Upload Failed',
        description: err?.response?.data?.message || 'Something went wrong.',
      });
    }
  };

  const handleUniversityUpload = async (file: File) => {
    toast({
      title: <div className="flex items-center gap-2"><CheckCircle className="text-green-500" /> Success</div> as any,
      description: `University data from "${file.name}" received.`,
    });
  };

  const handleLogout = () => {
    logout();
    router.push('/admin/login');
  };

  if (!isLoggedIn) return null;

  return (
    <div className="container mx-auto py-12 px-4">
      <div className="flex items-center justify-between mb-2">
        <h1 className="font-headline text-4xl font-bold text-primary">Admin Dashboard</h1>
        <Button variant="outline" onClick={handleLogout}>
          <LogOut className="mr-2 h-4 w-4" /> Logout
        </Button>
      </div>
      <p className="text-muted-foreground mb-8">Manage university and course data from here.</p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
        <UploadCard
          title="Universities"
          description="Upload a CSV file with university information."
          onUpload={handleUniversityUpload}
        />
        <UploadCard
          title="Courses"
          description="Upload the provided courses CSV to save into MongoDB via backend."
          onUpload={handleCourseUpload}
        />
      </div>

      <div>
        <h2 className="font-headline text-2xl font-bold mb-4 text-primary flex items-center gap-2">
          <BookOpen className="text-accent" /> Courses in Database
        </h2>
        {token && <CourseList token={token} />}
      </div>
    </div>
  );
}
