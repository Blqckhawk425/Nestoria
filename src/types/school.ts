/**
 * Codenza School - Domain Types
 * Students, Classes, Teachers, Attendance, Fees, Report Cards
 */

export type FeePaymentStatus = 'paid' | 'partial' | 'overdue' | 'waived';
export type GradeLevel = 'Grade 1' | 'Grade 2' | 'Grade 3' | 'Grade 4' | 'Grade 5' | 'Grade 6' | 'JSS 1' | 'JSS 2' | 'JSS 3' | 'SS 1' | 'SS 2' | 'SS 3';

export interface StudentGrade {
  subject: string;
  score: number; // 0-100
  letterGrade: 'A' | 'B' | 'C' | 'D' | 'F';
  teacherRemark?: string;
}

export interface Student {
  id: string;
  organizationId: string;
  studentIdNumber: string; // e.g. STU-2026-089
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: 'male' | 'female' | 'other';
  gradeLevel: GradeLevel;
  section: string;
  guardianName: string;
  guardianEmail: string;
  guardianPhone: string;
  guardianAddress?: string;
  enrollmentDate: string;
  status: 'active' | 'suspended' | 'graduated' | 'transferred';
  attendanceRate: number; // e.g. 96.5%
  feeStatus: FeePaymentStatus;
  grades: StudentGrade[];
  aiReportComments?: string;
  avatarUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Classroom {
  id: string;
  organizationId: string;
  name: string; // e.g. "Grade 10 - Blue Sapphire"
  gradeLevel: GradeLevel;
  roomNumber: string;
  capacity: number;
  enrolledStudentsCount: number;
  classTeacher: {
    id: string;
    name: string;
    email: string;
  };
  subjects: string[];
}

export interface SchoolFeeInvoice {
  id: string;
  organizationId: string;
  studentId: string;
  studentName: string;
  gradeLevel: GradeLevel;
  term: 'First Term' | 'Second Term' | 'Third Term' | 'Summer Session';
  academicYear: string; // e.g. "2025/2026"
  tuitionFee: number;
  facilityFee: number;
  techFee: number;
  totalAmount: number;
  amountPaid: number;
  balanceDue: number;
  currency: 'NGN' | 'USD' | 'EUR' | 'GBP';
  status: FeePaymentStatus;
  dueDate: string;
  receiptNumber?: string;
  paidAt?: string;
}

export interface SchoolMetrics {
  totalStudentsCount: number;
  activeClassesCount: number;
  averageAttendanceRate: number;
  feeCollectionRate: number; // e.g. 92%
  totalFeesCollected: number;
  outstandingFeesAmount: number;
  currency: 'NGN' | 'USD' | 'EUR' | 'GBP';
  teachingStaffCount: number;
}
