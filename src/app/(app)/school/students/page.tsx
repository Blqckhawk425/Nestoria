'use client';

/**
 * Codenza School - Student Directory & AI Report Card Dossiers
 */

import React, { useState, useEffect } from 'react';
import {
  GraduationCap,
  Plus,
  Search,
  Sparkles,
  User,
  Mail,
  Phone,
  BookOpen,
  CheckCircle2,
  Calendar,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useAiAssistant } from '@/context/AiAssistantContext';
import { useToast } from '@/context/ToastContext';
import { api } from '@/lib/api/client';
import { Student, GradeLevel } from '@/types/school';
import { formatDate } from '@/lib/formatters';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/Table';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';

export default function StudentsPage() {
  const { activeOrganization } = useAuth();
  const { openDrawer } = useAiAssistant();
  const toast = useToast();
  const [students, setStudents] = useState<Student[]>([]);
  const [search, setSearch] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [isEnrollModalOpen, setIsEnrollModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Enrollment form state
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [gradeLevel, setGradeLevel] = useState<GradeLevel>('SS 2');
  const [section, setSection] = useState('Gold');
  const [guardianName, setGuardianName] = useState('');
  const [guardianEmail, setGuardianEmail] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');

  const fetchStudents = async () => {
    try {
      const data = await api.get<Student[]>('/school/students');
      setStudents(data || []);
      if (data && data.length > 0 && !selectedStudent) {
        setSelectedStudent(data[0]);
      }
    } catch {
      // Fallback
    }
  };

  useEffect(() => {
    if (activeOrganization) {
      fetchStudents();
    }
  }, [activeOrganization]);

  const handleEnrollStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim()) return;

    setIsSubmitting(true);
    try {
      const created = await api.post<Student>('/school/students', {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        gradeLevel,
        section,
        guardianName,
        guardianEmail,
        guardianPhone,
      });

      setStudents((prev) => [created, ...prev]);
      setSelectedStudent(created);
      setIsEnrollModalOpen(false);
      setFirstName('');
      setLastName('');
      setGuardianName('');
      setGuardianEmail('');
      toast.success('Student Enrolled', `Registered ${created.firstName} ${created.lastName} in ${gradeLevel}.`);
    } catch (err: any) {
      toast.error('Enrollment Failed', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const filtered = students.filter(
    (s) =>
      s.firstName.toLowerCase().includes(search.toLowerCase()) ||
      s.lastName.toLowerCase().includes(search.toLowerCase()) ||
      s.studentIdNumber.toLowerCase().includes(search.toLowerCase()) ||
      s.guardianName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading font-bold text-2xl text-brand-charcoal-900 dark:text-white">
            Student Information & Dossiers
          </h1>
          <p className="text-xs sm:text-sm text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-1">
            Student academic history, attendance records, and AI-assisted term report card generation.
          </p>
        </div>

        <Button
          variant="primary"
          leftIcon={<Plus className="w-4 h-4" />}
          onClick={() => setIsEnrollModalOpen(true)}
        >
          Enroll New Student
        </Button>
      </div>

      {/* Main Grid: Student List & Detailed Dossier Drawer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Table */}
        <div className="lg:col-span-7 space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-3 text-brand-charcoal-400" />
            <input
              type="text"
              placeholder="Search by student name, ID, or guardian..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-10 pl-9 pr-4 text-xs bg-white dark:bg-brand-charcoal-900 border border-brand-charcoal-200 dark:border-brand-charcoal-800 rounded-xl text-brand-charcoal-900 dark:text-white placeholder:text-brand-charcoal-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <Card className="overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student Name & ID</TableHead>
                  <TableHead>Grade</TableHead>
                  <TableHead>Attendance</TableHead>
                  <TableHead className="text-right">Dossier</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((stu) => {
                  const isSelected = selectedStudent?.id === stu.id;
                  return (
                    <TableRow
                      key={stu.id}
                      onClick={() => setSelectedStudent(stu)}
                      className={`cursor-pointer ${isSelected ? 'bg-purple-50/70 dark:bg-purple-950/40' : ''}`}
                    >
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-full bg-brand-charcoal-100 dark:bg-brand-charcoal-800 flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden">
                            {stu.avatarUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={stu.avatarUrl} alt={stu.firstName} className="w-full h-full object-cover" />
                            ) : (
                              <span>{stu.firstName[0]}</span>
                            )}
                          </div>
                          <div>
                            <p className="font-semibold text-xs text-brand-charcoal-900 dark:text-white">
                              {stu.firstName} {stu.lastName}
                            </p>
                            <p className="text-[10px] font-mono text-brand-charcoal-400">{stu.studentIdNumber}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="purple" size="sm">{stu.gradeLevel}</Badge>
                      </TableCell>
                      <TableCell className="text-xs font-bold text-emerald-600">
                        {stu.attendanceRate}%
                      </TableCell>
                      <TableCell className="text-right">
                        <span className={`text-xs font-bold ${isSelected ? 'text-purple-600' : 'text-brand-charcoal-400'}`}>
                          {isSelected ? 'Active →' : 'View'}
                        </span>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>
        </div>

        {/* Right: Selected Student Academic Dossier & AI Comments */}
        <div className="lg:col-span-5">
          {selectedStudent ? (
            <Card className="p-6 space-y-6">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
                    Academic Dossier
                  </span>
                  <h3 className="font-heading font-bold text-xl text-brand-charcoal-900 dark:text-white mt-0.5">
                    {selectedStudent.firstName} {selectedStudent.lastName}
                  </h3>
                  <p className="text-xs text-brand-charcoal-500">{selectedStudent.gradeLevel} ({selectedStudent.section}) • ID: {selectedStudent.studentIdNumber}</p>
                </div>
                <Badge variant={selectedStudent.attendanceRate >= 95 ? 'emerald' : 'amber'} size="sm">
                  {selectedStudent.attendanceRate}% Attendance
                </Badge>
              </div>

              {/* Guardian Info */}
              <div className="p-4 rounded-xl bg-brand-charcoal-50 dark:bg-brand-charcoal-800/60 border border-brand-charcoal-200/70 dark:border-brand-charcoal-700/60 space-y-1.5 text-xs">
                <p className="font-bold text-brand-charcoal-700 dark:text-brand-charcoal-300">Guardian Contact:</p>
                <p className="text-brand-charcoal-600 dark:text-brand-charcoal-400">{selectedStudent.guardianName} ({selectedStudent.guardianPhone})</p>
                <p className="text-brand-charcoal-600 dark:text-brand-charcoal-400">{selectedStudent.guardianEmail}</p>
              </div>

              {/* Academic Grades Table */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-brand-charcoal-900 dark:text-white uppercase tracking-wider">
                  Term Course Performance
                </p>
                <div className="divide-y divide-brand-charcoal-100 dark:divide-brand-charcoal-800 border border-brand-charcoal-200 dark:border-brand-charcoal-800 rounded-xl overflow-hidden text-xs">
                  {selectedStudent.grades.map((g, idx) => (
                    <div key={idx} className="p-2.5 flex items-center justify-between bg-white dark:bg-brand-charcoal-900">
                      <span className="font-medium text-brand-charcoal-800 dark:text-brand-charcoal-200">{g.subject}</span>
                      <div className="flex items-center gap-2">
                        <span className="font-bold">{g.score}/100</span>
                        <Badge variant={g.letterGrade === 'A' ? 'emerald' : 'primary'} size="sm">
                          {g.letterGrade}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* AI Report Card Commentary */}
              <div className="p-4 rounded-2xl bg-gradient-to-tr from-purple-50/80 to-indigo-50/80 dark:from-purple-950/40 dark:to-indigo-950/40 border border-purple-200 dark:border-purple-800/80 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-purple-900 dark:text-purple-200">
                    <Sparkles className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                    <span>AI Report Card Remark</span>
                  </div>
                  <button
                    onClick={() =>
                      openDrawer(
                        'school',
                        'student_report',
                        `Draft academic term commentary for ${selectedStudent.firstName} ${selectedStudent.lastName} based on recent scores.`
                      )
                    }
                    className="text-[11px] text-purple-600 dark:text-purple-400 font-semibold hover:underline"
                  >
                    Regenerate →
                  </button>
                </div>
                <p className="text-xs text-purple-950 dark:text-purple-200/90 leading-relaxed">
                  {selectedStudent.aiReportComments}
                </p>
              </div>

              {/* Actions */}
              <div className="pt-2 border-t border-brand-charcoal-100 dark:border-brand-charcoal-800 flex gap-2">
                <Button
                  variant="primary"
                  size="sm"
                  className="flex-1"
                  onClick={() => toast.success('Report Card Printed', `Official academic transcript exported for ${selectedStudent.firstName}.`)}
                >
                  Export Official Report Card
                </Button>
              </div>
            </Card>
          ) : (
            <Card className="p-12 text-center text-brand-charcoal-400">
              <p className="text-xs font-medium">Select a student from the directory to inspect grades and transcripts.</p>
            </Card>
          )}
        </div>
      </div>

      {/* Enroll Student Modal */}
      <Modal
        isOpen={isEnrollModalOpen}
        onClose={() => setIsEnrollModalOpen(false)}
        title="Enroll New Student"
        description="Register an incoming student into Codenza School SIS."
      >
        <form onSubmit={handleEnrollStudent} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="First Name"
              placeholder="e.g. Tariq"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              required
            />
            <Input
              label="Last Name"
              placeholder="e.g. Ibrahim"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Grade Level"
              value={gradeLevel}
              onChange={(e) => setGradeLevel(e.target.value as GradeLevel)}
              options={[
                { value: 'SS 2', label: 'Senior Secondary 2 (SS 2)' },
                { value: 'SS 1', label: 'Senior Secondary 1 (SS 1)' },
                { value: 'JSS 3', label: 'Junior Secondary 3 (JSS 3)' },
                { value: 'Grade 6', label: 'Primary Grade 6' },
              ]}
            />
            <Input
              label="Section / Stream"
              placeholder="Gold / Emerald"
              value={section}
              onChange={(e) => setSection(e.target.value)}
            />
          </div>

          <Input
            label="Guardian Full Name"
            placeholder="e.g. Engr. Musa Ibrahim"
            value={guardianName}
            onChange={(e) => setGuardianName(e.target.value)}
            required
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Guardian Email"
              type="email"
              placeholder="musa@email.com"
              value={guardianEmail}
              onChange={(e) => setGuardianEmail(e.target.value)}
              required
            />
            <Input
              label="Guardian Phone"
              placeholder="+234 803 000 0000"
              value={guardianPhone}
              onChange={(e) => setGuardianPhone(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-brand-charcoal-100 dark:border-brand-charcoal-800">
            <Button variant="outline" type="button" onClick={() => setIsEnrollModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" isLoading={isSubmitting}>
              Enroll Student
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
