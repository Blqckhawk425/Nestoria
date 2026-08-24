'use client';

/**
 * Codenza School - Academic Operations, Attendance & Tuition Suite
 */

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  GraduationCap,
  Users,
  Calendar,
  CreditCard,
  Plus,
  Sparkles,
  ArrowRight,
  TrendingUp,
  CheckCircle2,
  BookOpen,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useAiAssistant } from '@/context/AiAssistantContext';
import { api } from '@/lib/api/client';
import { SchoolMetrics, Student, Classroom } from '@/types/school';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { StatCard } from '@/components/ui/StatCard';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/Table';
import { AreaChart } from '@/components/ui/Charts';
import { AiBadge } from '@/components/ui/AiBadge';

export default function SchoolDashboard() {
  const { activeOrganization } = useAuth();
  const { openDrawer } = useAiAssistant();
  const [metrics, setMetrics] = useState<SchoolMetrics | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadSchoolData() {
      setIsLoading(true);
      try {
        const [m, s, c] = await Promise.all([
          api.get<SchoolMetrics>('/school/metrics'),
          api.get<Student[]>('/school/students'),
          api.get<Classroom[]>('/school/classes'),
        ]);
        setMetrics(m);
        setStudents(s || []);
        setClassrooms(c || []);
      } catch {
        // Fallback
      } finally {
        setIsLoading(false);
      }
    }

    if (activeOrganization) {
      loadSchoolData();
    }
  }, [activeOrganization]);

  const currency = activeOrganization?.settings.defaultCurrency || 'NGN';

  const attendanceTrend = [
    { label: 'Week 1', value: 95.2 },
    { label: 'Week 2', value: 96.8 },
    { label: 'Week 3', value: 97.4 },
    { label: 'Week 4', value: 98.2 },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <GraduationCap className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            <h1 className="font-heading font-bold text-2xl text-brand-charcoal-900 dark:text-white">
              Codenza School
            </h1>
            <Badge variant="school" size="sm">Academic Suite</Badge>
          </div>
          <p className="text-xs sm:text-sm text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-1">
            Student Information System, AI-assisted academic report cards, attendance, and fee tracking.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <AiBadge
            label="AI Report Card Copilot"
            domain="school"
            action="student_report"
            prompt="Generate comprehensive term report card remarks for senior secondary students."
          />
          <Link href="/school/students">
            <Button variant="primary" size="sm" leftIcon={<Plus className="w-4 h-4" />}>
              Enroll New Student
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Enrolled Students"
          value={metrics?.totalStudentsCount || 2}
          subtitle="Across active grade levels"
          change={6.4}
          accentColor="purple"
          icon={<GraduationCap className="w-5 h-5" />}
        />

        <StatCard
          title="Attendance Rate"
          value={`${metrics?.averageAttendanceRate || 96.6}%`}
          subtitle="Term-to-date average"
          change={1.2}
          accentColor="emerald"
          icon={<CheckCircle2 className="w-5 h-5" />}
        />

        <StatCard
          title="Tuition Fees Collected"
          value={formatCurrency(metrics?.totalFeesCollected || 2500000, currency)}
          subtitle="91.5% Collection Rate"
          accentColor="blue"
          icon={<CreditCard className="w-5 h-5" />}
        />

        <StatCard
          title="Active Classrooms"
          value={metrics?.activeClassesCount || 2}
          subtitle={`${metrics?.teachingStaffCount || 18} Teaching Faculty`}
          accentColor="amber"
          icon={<BookOpen className="w-5 h-5" />}
        />
      </div>

      {/* Charts & Classroom Highlights */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8">
          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <CardTitle>Senior School Attendance Rate (%)</CardTitle>
                <p className="text-xs text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-0.5">
                  Weekly biometric & classroom attendance percentage
                </p>
              </div>
              <Badge variant="purple" size="sm" dot>Term Average 96.6%</Badge>
            </div>
            <AreaChart data={attendanceTrend} height={220} color="purple" valueSuffix="%" />
          </Card>
        </div>

        {/* Classes List */}
        <div className="lg:col-span-4">
          <Card className="p-6 h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <CardTitle>Active Classes</CardTitle>
                <Link href="/school/classes" className="text-xs text-purple-600 font-semibold hover:underline">
                  Timetable →
                </Link>
              </div>
              <div className="space-y-3 mt-4">
                {classrooms.map((cls) => (
                  <div
                    key={cls.id}
                    className="p-3 rounded-xl bg-brand-charcoal-50 dark:bg-brand-charcoal-800/60 border border-brand-charcoal-200/70 dark:border-brand-charcoal-700/60 space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-brand-charcoal-900 dark:text-white truncate">
                        {cls.name}
                      </span>
                      <Badge variant="purple" size="sm">
                        {cls.enrolledStudentsCount}/{cls.capacity} Students
                      </Badge>
                    </div>
                    <p className="text-[11px] text-brand-charcoal-500 truncate">
                      Teacher: {cls.classTeacher.name}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              className="w-full mt-4"
              onClick={() => openDrawer('school', 'student_report', 'Draft academic term commentary and behavioral report card remarks.')}
              leftIcon={<Sparkles className="w-3.5 h-3.5 text-purple-500" />}
            >
              AI Report Card Remarks
            </Button>
          </Card>
        </div>
      </div>

      {/* Student Directory Snapshot */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Enrolled Students</CardTitle>
            <p className="text-xs text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-0.5">
              Academic standing, fee settlement status, and guardian contacts.
            </p>
          </div>
          <Link href="/school/students">
            <Button variant="ghost" size="sm" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
              Full Student Records
            </Button>
          </Link>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Grade Level</TableHead>
                <TableHead>Attendance</TableHead>
                <TableHead>Guardian</TableHead>
                <TableHead>Tuition Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {students.map((student) => (
                <TableRow key={student.id}>
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-brand-charcoal-100 overflow-hidden shrink-0">
                        {student.avatarUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={student.avatarUrl} alt={student.firstName} className="w-full h-full object-cover" />
                        ) : (
                          <span>{student.firstName[0]}</span>
                        )}
                      </div>
                      <div>
                        <p className="font-semibold text-xs text-brand-charcoal-900 dark:text-white">
                          {student.firstName} {student.lastName}
                        </p>
                        <p className="text-[10px] font-mono text-brand-charcoal-400">{student.studentIdNumber}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="purple" size="sm">{student.gradeLevel} ({student.section})</Badge>
                  </TableCell>
                  <TableCell className="text-xs font-bold text-emerald-600">
                    {student.attendanceRate}%
                  </TableCell>
                  <TableCell className="text-xs text-brand-charcoal-600 dark:text-brand-charcoal-300">
                    {student.guardianName}
                  </TableCell>
                  <TableCell>
                    <Badge variant={student.feeStatus === 'paid' ? 'emerald' : 'amber'} size="sm" dot>
                      {student.feeStatus.toUpperCase()}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Link
                      href="/school/students"
                      className="text-xs text-purple-600 dark:text-purple-400 font-bold hover:underline"
                    >
                      Dossier →
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
