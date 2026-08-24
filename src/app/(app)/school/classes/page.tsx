'use client';

/**
 * Codenza School - Classes, Timetables & Staff Allocations
 */

import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Users,
  Calendar,
  Plus,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api/client';
import { Classroom } from '@/types/school';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';

export default function ClassesPage() {
  const { activeOrganization } = useAuth();
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);

  useEffect(() => {
    async function loadClasses() {
      try {
        const data = await api.get<Classroom[]>('/school/classes');
        setClassrooms(data || []);
      } catch {
        // Fallback
      }
    }
    if (activeOrganization) {
      loadClasses();
    }
  }, [activeOrganization]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading font-bold text-2xl text-brand-charcoal-900 dark:text-white">
            Classrooms & Timetables
          </h1>
          <p className="text-xs sm:text-sm text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-1">
            Class sections, subject curriculum, and assigned teaching faculty.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {classrooms.map((cls) => (
          <Card key={cls.id} hoverEffect className="p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
                  {cls.gradeLevel}
                </span>
                <h3 className="font-heading font-bold text-lg text-brand-charcoal-900 dark:text-white mt-0.5">
                  {cls.name}
                </h3>
                <p className="text-xs text-brand-charcoal-500">{cls.roomNumber}</p>
              </div>
              <Badge variant="purple" size="sm">
                {cls.enrolledStudentsCount}/{cls.capacity} Capacity
              </Badge>
            </div>

            <div className="p-3 rounded-xl bg-brand-charcoal-50 dark:bg-brand-charcoal-800/60 border border-brand-charcoal-200/70 dark:border-brand-charcoal-700/60 text-xs">
              <span className="font-bold text-brand-charcoal-700 dark:text-brand-charcoal-300">Lead Teacher: </span>
              <span className="text-brand-charcoal-600 dark:text-brand-charcoal-400">{cls.classTeacher.name} ({cls.classTeacher.email})</span>
            </div>

            <div>
              <p className="text-xs font-bold text-brand-charcoal-900 dark:text-white uppercase tracking-wider mb-2">
                Enrolled Subjects
              </p>
              <div className="flex flex-wrap gap-1.5">
                {cls.subjects.map((sub, i) => (
                  <span key={i} className="px-2.5 py-1 rounded-lg text-xs bg-brand-charcoal-100 dark:bg-brand-charcoal-800 text-brand-charcoal-700 dark:text-brand-charcoal-300 font-medium">
                    {sub}
                  </span>
                ))}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
