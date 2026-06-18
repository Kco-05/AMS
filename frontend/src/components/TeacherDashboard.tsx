/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  Teacher, 
  User, 
  Student,
  ClassSession, 
  Attendance, 
  Subject, 
  Section, 
  Department, 
  TeachingAssignment, 
  SemesterOffering, 
  DepartmentSubject,
  AttendanceAudit,
  AttendanceStatus
} from '../types';
import { 
  PlusCircle, 
  Users, 
  Calendar as CalendarIcon, 
  Clock, 
  FileSpreadsheet, 
  Edit3, 
  CheckCircle, 
  XCircle, 
  AlertCircle,
  HelpCircle,
  History,
  TrendingUp,
  Download,
  Flame,
  CheckCircle2,
  Trash2,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

interface TeacherDashboardProps {
  currentTeacher: Teacher;
  currentTeacherUser: User;
  allStudents: Student[];
  allUsers: User[];
  allSessions: ClassSession[];
  allAttendance: Attendance[];
  allSubjects: Subject[];
  allSections: Section[];
  allDepartments: Department[];
  allTeachingAssignments: TeachingAssignment[];
  allSemesterOfferings: SemesterOffering[];
  allDeptSubjects: DepartmentSubject[];
  allAudits: AttendanceAudit[];
  onAddSession: (newSession: ClassSession, attendanceList: Attendance[]) => void;
  onUpdateAttendance: (sessionId: string, updatedAttendance: Attendance[], auditsToAdd: AttendanceAudit[]) => void;
  onDeleteSession?: (sessionId: string) => void;
}

export default function TeacherDashboard({
  currentTeacher,
  currentTeacherUser,
  allStudents,
  allUsers,
  allSessions,
  allAttendance,
  allSubjects,
  allSections,
  allDepartments,
  allTeachingAssignments,
  allSemesterOfferings,
  allDeptSubjects,
  allAudits,
  onAddSession,
  onUpdateAttendance,
  onDeleteSession
}: TeacherDashboardProps) {

  // Current semester is 6, past is 5
  const [selectedSemesterView, setSelectedSemesterView] = useState<number>(6);

  // States
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'classes' | 'history' | 'audit' | 'previous'>('classes');
  
  // State for toggling row expansion to reduce congestion in tables
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(null);
  
  // Create Session Form State
  const [sessionForm, setSessionForm] = useState({
    assignmentId: '',
    date: new Date().toISOString().split('T')[0],
    startTime: '10:30',
    endTime: '11:30',
    hours: 1,
    topic: ''
  });

  // Selected session to edit attendance
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [draftAttendance, setDraftAttendance] = useState<{ [studentId: string]: { status: AttendanceStatus; remarks: string } }>({});
  const [auditReason, setAuditReason] = useState('');
  const [showAuditFields, setShowAuditFields] = useState(false);

  // Teacher's specific teaching assignments for current year (ay_2)
  const teacherAssignments = useMemo(() => {
    return allTeachingAssignments.filter(
      ta => ta.teacher_id === currentTeacher.id && ta.academic_year_id === 'ay_2'
    );
  }, [allTeachingAssignments, currentTeacher.id]);

  // Derived subjects and sections taught
  const assignedClassesList = useMemo(() => {
    return teacherAssignments.map(ta => {
      // Find subject via semester offering
      const offering = allSemesterOfferings.find(o => o.id === ta.offering_id);
      if (!offering) return null;
      
      const ds = allDeptSubjects.find(item => item.id === offering.dept_subject_id);
      if (!ds) return null;

      const sub = allSubjects.find(s => s.id === ds.subject_id);
      const sec = allSections.find(s => s.id === ta.section_id);

      // Student count in this section
      const studentCount = allStudents.filter(s => s.section_id === ta.section_id).length;

      // Class Sessions created for this assignment
      const assignmentSessions = allSessions.filter(s => s.assignment_id === ta.id);
      const classesConducted = assignmentSessions.reduce((acc, s) => acc + s.hours, 0);

      return {
        id: ta.id,
        subject: sub,
        section: sec,
        semester: ds.semester,
        studentCount,
        classesConducted,
        sessionsCount: assignmentSessions.length
      };
    }).filter(Boolean);
  }, [teacherAssignments, allSemesterOfferings, allDeptSubjects, allSubjects, allSections, allStudents, allSessions]);

  // Teacher's historical sessions conducted (current year)
  const teacherSessions = useMemo(() => {
    const assignmentIds = teacherAssignments.map(ta => ta.id);
    return allSessions
      .filter(sess => assignmentIds.includes(sess.assignment_id))
      .sort((a, b) => b.date.localeCompare(a.date) || b.start_time.localeCompare(a.start_time));
  }, [allSessions, teacherAssignments]);

  // Setup form assignment default
  React.useEffect(() => {
    if (teacherAssignments.length > 0 && !sessionForm.assignmentId) {
      setSessionForm(prev => ({ ...prev, assignmentId: teacherAssignments[0].id }));
    }
  }, [teacherAssignments, sessionForm.assignmentId]);

  // Open attendance marker
  const handleOpenMarker = (session: ClassSession) => {
    setEditingSessionId(session.id);
    setAuditReason('');
    setShowAuditFields(false);

    // Filter students for this section
    const ta = allTeachingAssignments.find(t => t.id === session.assignment_id);
    if (!ta) return;

    const sectionStudents = allStudents.filter(s => s.section_id === ta.section_id);
    
    const draft: typeof draftAttendance = {};
    sectionStudents.forEach(st => {
      const att = allAttendance.find(a => a.session_id === session.id && a.student_id === st.id);
      draft[st.id] = {
        status: att?.status || 'ABSENT',
        remarks: att?.remarks || ''
      };
    });
    setDraftAttendance(draft);
  };

  // Bulk Apply attendance
  const handleBulkMark = (status: AttendanceStatus) => {
    const updatedDraft = { ...draftAttendance };
    Object.keys(updatedDraft).forEach(studentId => {
      updatedDraft[studentId] = {
        ...updatedDraft[studentId],
        status: status
      };
    });
    setDraftAttendance(updatedDraft);
    setShowAuditFields(true); // requires audit tracking because something is modified
  };

  // Status handler for a single student in list
  const handleSingleStatusChange = (studentId: string, status: AttendanceStatus) => {
    setDraftAttendance(prev => ({
      ...prev,
      [studentId]: { ...prev[studentId], status }
    }));
    setShowAuditFields(true);
  };

  const handleSingleRemarkChange = (studentId: string, remarks: string) => {
    setDraftAttendance(prev => ({
      ...prev,
      [studentId]: { ...prev[studentId], remarks }
    }));
  };

  // Save modified or marked attendance
  const handleSaveAttendance = () => {
    if (!editingSessionId) return;

    // Build lists of changes to log audits
    const ta = allTeachingAssignments.find(t => {
      const sess = allSessions.find(s => s.id === editingSessionId);
      return t.id === sess?.assignment_id;
    });
    if (!ta) return;

    const sectionStudents = allStudents.filter(s => s.section_id === ta.section_id);
    const auditsList: AttendanceAudit[] = [];
    const updatedAttendanceRecords: Attendance[] = [];

    sectionStudents.forEach(st => {
      const preAtt = allAttendance.find(a => a.session_id === editingSessionId && a.student_id === st.id);
      const draftVal = draftAttendance[st.id] || { status: 'ABSENT', remarks: '' };
      
      const isNew = !preAtt;
      const isChanged = preAtt && preAtt.status !== draftVal.status;

      // Update Attendance record
      updatedAttendanceRecords.push({
        id: preAtt?.id || `att_reg_${editingSessionId}_${st.id}`,
        session_id: editingSessionId,
        student_id: st.id,
        status: draftVal.status,
        remarks: draftVal.remarks || null,
        modified_by: currentTeacher.id,
        modified_at: new Date().toISOString().replace('T', ' ').substring(0, 16)
      });

      // Audit if changed
      if (isChanged && preAtt) {
         auditsList.push({
           id: `audit_${Date.now()}_${st.id}_${Math.random().toString(36).substr(2,4)}`,
           attendance_id: preAtt.id,
           old_status: preAtt.status,
           new_status: draftVal.status,
           changed_by: currentTeacher.id,
           changed_at: new Date().toISOString().replace('T', ' ').substring(0, 16),
           reason: auditReason || 'Instructors manual update'
         });
      }
    });

    onUpdateAttendance(editingSessionId, updatedAttendanceRecords, auditsList);
    setEditingSessionId(null);
    setAuditReason('');
    setShowAuditFields(false);
  };

  // Creating session form submission
  const handleCreateSessionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionForm.assignmentId) return;

    const newSessionId = `sess_${Date.now()}`;
    const newSession: ClassSession = {
      id: newSessionId,
      assignment_id: sessionForm.assignmentId,
      date: sessionForm.date,
      start_time: sessionForm.startTime,
      end_time: sessionForm.endTime,
      hours: Number(sessionForm.hours),
      topic: sessionForm.topic,
      created_by: currentTeacher.id,
      created_at: new Date().toISOString().replace('T', ' ').substring(0, 16)
    };

    // Prepopulate all students in the mapped section as ABSENT (SRS Requirement!)
    const ta = allTeachingAssignments.find(t => t.id === sessionForm.assignmentId);
    if (!ta) return;

    const sectionStudents = allStudents.filter(s => s.section_id === ta.section_id);
    const prefilledAttendance: Attendance[] = sectionStudents.map(st => ({
      id: `att_${newSessionId}_${st.id}`,
      session_id: newSessionId,
      student_id: st.id,
      status: 'ABSENT', // Default status pre-populated as absolutely ABSENT
      remarks: null,
      modified_by: null,
      modified_at: null
    }));

    onAddSession(newSession, prefilledAttendance);
    
    // Automatically trigger marker editor so they can mark them present right now
    setShowCreateModal(false);
    handleOpenMarker(newSession);

    // Reset Form
    setSessionForm({
      assignmentId: teacherAssignments[0]?.id || '',
      date: new Date().toISOString().split('T')[0],
      startTime: '10:30',
      endTime: '11:30',
      hours: 1,
      topic: ''
    });
  };

  // Filter audit logs belonging to this teacher's sessions
  const teacherAudits = useMemo(() => {
    const sessionIds = teacherSessions.map(s => s.id);
    // find attendance records belonging to teacher's sessions
    const attIds = allAttendance.filter(a => sessionIds.includes(a.session_id)).map(a => a.id);
    return allAudits.filter(aud => attIds.includes(aud.attendance_id));
  }, [allAudits, teacherSessions, allAttendance]);

  // CSV Exporter for Teacher
  const handleExportCSV = (assignmentId: string) => {
    const ta = allTeachingAssignments.find(t => t.id === assignmentId);
    if (!ta) return;

    const offering = allSemesterOfferings.find(o => o.id === ta.offering_id);
    if (!offering) return;

    const ds = allDeptSubjects.find(item => item.id === offering.dept_subject_id);
    if (!ds) return;

    const sub = allSubjects.find(s => s.id === ds.subject_id);
    const sec = allSections.find(s => s.id === ta.section_id);
    if (!sub || !sec) return;

    // Get all sessions for this assignment
    const assignmentSessions = allSessions.filter(s => s.assignment_id === assignmentId);
    const sIdList = assignmentSessions.map(s => s.id);
    const secStudents = allStudents.filter(st => st.section_id === ta.section_id);

    // CSV format: Student Name, USN, Total Classes, Attended, Percentage, Status
    const headers = ['Student Name', 'USN', 'Total Hours Conducted', 'Total Hours Attended', 'Attendance Percentage', 'Status (Eligible/Shortage)'];
    const rows = secStudents.map(st => {
      const u = allUsers.find(user => user.id === st.user_id);
      
      let hoursAttended = 0;
      let hoursConducted = 0;

      for (const sess of assignmentSessions) {
        hoursConducted += sess.hours;
        const att = allAttendance.find(a => a.session_id === sess.id && a.student_id === st.id);
        if (att && (att.status === 'PRESENT' || att.status === 'LATE' || att.status === 'EXCUSED')) {
          hoursAttended += sess.hours;
        }
      }

      const pct = hoursConducted > 0 ? Math.round((hoursAttended / hoursConducted) * 10000) / 100 : 100;
      return [
        `"${u?.name || 'Unknown'}"`,
        st.usn,
        hoursConducted,
        hoursAttended,
        `${pct}%`,
        pct >= 75 ? 'ELIGIBLE' : 'SHORTAGE'
      ];
    });

    const csvContent = [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Attendance_Report_${sub.code}_${sec.name}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      
      {/* Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border border-natural-sand">
        <div>
          <span className="text-xs font-semibold text-[#8AA682] bg-[#8AA682]/15 px-2.5 py-1 rounded-full uppercase tracking-wider font-mono">
            Faculty Dashboard
          </span>
          <h2 className="text-3xl font-serif font-medium text-natural-dark mt-2" id="teacher_welcome_name">
            Welcome, {currentTeacherUser.name}
          </h2>
          <p className="text-xs text-natural-muted mt-1">
            Designation: <span className="font-semibold text-natural-dark">{currentTeacher.designation}</span> | Department: {currentTeacher.department_id === 'dept_cse' ? 'Computer Science & Engineering' : 'Electronics & Communication'}
          </p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-1.5 text-xs bg-[#8AA682] hover:bg-[#7a9572] font-semibold px-4 py-2.5 rounded-lg text-white shadow-sm transition active:scale-95 cursor-pointer"
        >
          <PlusCircle className="h-4 w-4" />
          Create Class Session & Prepopulate
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-natural-sand">
        <button
          onClick={() => { setActiveTab('classes'); setEditingSessionId(null); }}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
            activeTab === 'classes' ? 'border-[#8AA682] text-natural-dark font-bold' : 'border-transparent text-natural-muted hover:text-natural-dark'
          }`}
        >
          Assigned Classes ({assignedClassesList.length})
        </button>
        <button
          onClick={() => { setActiveTab('history'); setEditingSessionId(null); }}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
            activeTab === 'history' ? 'border-[#8AA682] text-natural-dark font-bold' : 'border-transparent text-natural-muted hover:text-natural-dark'
          }`}
        >
          Conducted History ({teacherSessions.length})
        </button>
        <button
          onClick={() => { setActiveTab('audit'); setEditingSessionId(null); }}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
            activeTab === 'audit' ? 'border-[#8AA682] text-natural-dark font-bold' : 'border-transparent text-natural-muted hover:text-natural-dark'
          }`}
        >
          My Audit Trail Logs ({teacherAudits.length})
        </button>
        <button
          onClick={() => { setActiveTab('previous'); setEditingSessionId(null); }}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
            activeTab === 'previous' ? 'border-[#8AA682] text-natural-dark font-bold' : 'border-transparent text-natural-muted hover:text-natural-dark'
          }`}
        >
          Previous Semester Logs
        </button>
      </div>

      {/* RENDER TAB CONTENTS */}

      {/* TAB 1: Assigned Classes */}
      {activeTab === 'classes' && !editingSessionId && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {assignedClassesList.map((cls: any) => {
            if (!cls) return null;
            return (
              <div key={cls.id} className="bg-white rounded-2xl shadow-sm border border-natural-sand p-6 flex flex-col justify-between hover:shadow-md transition">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-sky-50 text-sky-700">{cls.subject.code}</span>
                    <span className="text-[10px] font-semibold text-slate-500 bg-slate-50 px-2 py-0.5 rounded">Semester {cls.semester}</span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-800 mt-2.5 line-clamp-1">{cls.subject.name}</h3>
                  <p className="text-xs text-slate-400 mt-1">Section: <span className="font-bold text-slate-600">{cls.section.name}</span></p>

                  <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-slate-50 text-center">
                    <div>
                      <div className="text-[10px] text-slate-400 font-medium uppercase">Students</div>
                      <div className="text-xs font-bold text-slate-700">{cls.studentCount}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400 font-medium uppercase">Hours</div>
                      <div className="text-xs font-bold text-emerald-700">{cls.classesConducted} hrs</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400 font-medium uppercase">Sessions</div>
                      <div className="text-xs font-bold text-sky-700">{cls.sessionsCount}</div>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    onClick={() => handleExportCSV(cls.id)}
                    className="flex-1 flex items-center justify-center gap-1 text-[11px] bg-slate-100 hover:bg-slate-200 text-slate-700 py-1.5 px-2 rounded-lg font-medium transition active:scale-95"
                  >
                    <Download className="h-3 w-3" />
                    CSV Report
                  </button>
                  <button
                    onClick={() => {
                      setSessionForm(prev => ({ ...prev, assignmentId: cls.id }));
                      setShowCreateModal(true);
                    }}
                    className="flex-1 flex items-center justify-center gap-1 text-[11px] bg-sky-600 hover:bg-sky-700 text-white py-1.5 px-2 rounded-lg font-medium transition active:scale-95 shadow-sm"
                  >
                    <PlusCircle className="h-3 w-3" />
                    Add Session
                  </button>
                </div>
              </div>
            );
          })}
          {assignedClassesList.length === 0 && (
            <div className="col-span-3 text-center py-12 bg-white rounded-2xl border border-slate-100 text-slate-400 text-xs">
              No teaching assignments found for you. Please contact Department HOD to allocate subjects.
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Conducted History */}
      {activeTab === 'history' && !editingSessionId && (
        <div className="bg-white rounded-2xl shadow-sm border border-natural-sand overflow-hidden">
          <div className="px-6 py-5 border-b border-natural-cream flex items-center justify-between">
            <h3 className="text-lg font-serif font-medium text-natural-dark">Class Session Conducted Logs</h3>
            <span className="text-xs bg-natural-clay text-natural-muted px-2.5 py-1 rounded border border-natural-cream font-semibold">{teacherSessions.length} total sessions</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-natural-cream text-natural-muted text-[11px] font-bold uppercase tracking-wider bg-natural-clay/35">
                  <th className="py-3 pl-6">Date</th>
                  <th className="py-3">Subject & Sec</th>
                  <th className="py-3 text-center">Attendance</th>
                  <th className="py-3 pr-6 text-center w-24">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-xs">
                {teacherSessions.map((sess) => {
                  const ta = allTeachingAssignments.find(t => t.id === sess.assignment_id);
                  const offering = allSemesterOfferings.find(o => o?.id === ta?.offering_id);
                  const ds = allDeptSubjects.find(item => item.id === offering?.dept_subject_id);
                  const sub = allSubjects.find(s => s.id === ds?.subject_id);
                  const sec = allSections.find(s => s.id === ta?.section_id);

                  // Count present vs absent students
                  const sessionAttendance = allAttendance.filter(a => a.session_id === sess.id);
                  const presentCount = sessionAttendance.filter(a => a.status === 'PRESENT' || a.status === 'LATE' || a.status === 'EXCUSED').length;
                  const totalCount = sessionAttendance.length;
                  const isExpanded = expandedSessionId === sess.id;

                  return (
                    <React.Fragment key={sess.id}>
                      <tr 
                        onClick={() => setExpandedSessionId(isExpanded ? null : sess.id)}
                        className="hover:bg-slate-50/50 transition cursor-pointer"
                      >
                        <td className="py-3.5 pl-6 font-mono font-semibold text-natural-dark">
                          {sess.date}
                        </td>
                        <td className="py-3.5">
                          <div className="font-bold text-slate-800">{sub?.name}</div>
                          <div className="text-[10px] text-slate-400 font-mono mt-0.5">{sub?.code} • {sec?.name}</div>
                        </td>
                        <td className="py-3.5 text-center">
                          <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-semibold ${
                            presentCount === totalCount ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-150/70 text-slate-700 border border-slate-200'
                          }`}>
                            {presentCount} / {totalCount} Present
                          </span>
                        </td>
                        <td className="py-3.5 text-center pr-6">
                          <button
                            type="button"
                            className="text-natural-muted hover:text-natural-dark transition p-1 inline-flex items-center gap-1.5"
                          >
                            <span className="text-[10px] uppercase font-bold tracking-wider">{isExpanded ? 'Hide' : 'View'}</span>
                            {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                          </button>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-natural-clay/10">
                          <td colSpan={4} className="p-5 pl-8 border-l-2 border-[#8AA682]">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 leading-relaxed">
                              <div>
                                <span className="text-[10px] uppercase font-bold text-natural-muted tracking-wider block mb-1">Time & Duration</span>
                                <div className="text-xs font-semibold text-natural-dark flex items-center gap-1.5 font-mono">
                                  <Clock className="h-4 w-4 text-natural-muted" />
                                  {sess.start_time} - {sess.end_time} ({sess.hours} hr lecture)
                                </div>
                                <span className="text-[10px] text-slate-400 font-mono block mt-1">Session ID: {sess.id}</span>
                              </div>

                              <div className="md:col-span-2">
                                <span className="text-[10px] uppercase font-bold text-natural-muted tracking-wider block mb-1">Covered Lesson / Topic</span>
                                <p className="text-xs text-slate-700 bg-white p-2.5 rounded-lg border border-natural-sand font-medium">
                                  {sess.topic || <span className="text-slate-400 italic">No syllabus/lesson details specified for this slot.</span>}
                                </p>
                              </div>
                            </div>

                            <div className="mt-4 pt-4 border-t border-natural-cream flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <span className="text-[11px] text-natural-muted">
                                Registered attendance values can only be rectified under faculty signature logs.
                              </span>
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleOpenMarker(sess);
                                  }}
                                  className="text-[11px] bg-[#8AA682] text-white hover:bg-[#7a9572] px-4 py-2 font-bold rounded-lg shadow-sm transition active:scale-95"
                                >
                                  Mark & Edit Attendance Sheet
                                </button>
                                {onDeleteSession && (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (window.confirm("Are you sure you want to delete this session? It will permanently delete all attendance records associated with it.")) {
                                        onDeleteSession(sess.id);
                                      }
                                    }}
                                    className="text-[11px] bg-rose-50 text-rose-700 hover:bg-rose-100 px-3 py-2 font-bold rounded-lg transition"
                                    title="Delete Session"
                                  >
                                    <Trash2 className="h-3.5 w-3.5 inline mr-1" />
                                    Delete
                                  </button>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Audit Trail Logs */}
      {activeTab === 'audit' && !editingSessionId && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-slate-800">My Attendance Edits Audit Trail</h3>
            <p className="text-xs text-slate-500">Every edit made to existing student attendance states is archived below securely</p>
          </div>

          <div className="space-y-3">
            {teacherAudits.map((aud) => {
              // Get attendance record & student
              const att = allAttendance.find(a => a.id === aud.attendance_id);
              const sess = allSessions.find(s => s.id === att?.session_id);
              const st = allStudents.find(s => s.id === att?.student_id);
              const u = allUsers.find(user => user.id === st?.user_id);

              return (
                <div key={aud.id} className="p-4 bg-slate-50/50 rounded-xl border border-slate-200/60 text-xs flex justify-between gap-6">
                  <div>
                    <div className="flex items-center gap-2">
                      <History className="h-4 w-4 text-slate-400" />
                      <span className="font-bold text-slate-800">{u?.name || 'Student'}</span>
                      <span className="font-mono text-[10px] text-slate-400">({st?.usn})</span>
                    </div>

                    <div className="text-[10px] text-slate-500 font-mono mt-1">
                      Session Date: {sess?.date} | Modified on {aud.changed_at}
                    </div>

                    <div className="text-[11px] text-slate-600 mt-2 font-medium">
                      Justification: <span className="font-normal text-slate-500 italic">"{aud.reason || 'Not specified'}"</span>
                    </div>
                  </div>

                  <div className="text-right shrink-0 flex flex-col justify-center">
                    <div className="flex items-center gap-1 text-[10px] font-bold justify-end">
                      <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-700">{aud.old_status}</span>
                      <span>→</span>
                      <span className="px-1.5 py-0.5 rounded bg-sky-600 text-white">{aud.new_status}</span>
                    </div>
                    <div className="text-[9px] text-slate-400 font-mono mt-1">ID: {aud.id.substring(0, 12)}...</div>
                  </div>
                </div>
              );
            })}

            {teacherAudits.length === 0 && (
              <div className="text-center py-12 text-slate-400 text-xs">
                No attendance edit histories saved yet in this academic cycle.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: Previous Semester */}
      {activeTab === 'previous' && !editingSessionId && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-800">Historical Semester Sheets</h3>
              <p className="text-xs text-slate-500">Read-only historical attendance summaries of subjects you taught</p>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500">Select Past Semester:</span>
              <select
                className="text-xs bg-slate-50 border border-slate-300 rounded-md py-1 px-2 focus:outline-none"
                value={selectedSemesterView}
                onChange={(e) => setSelectedSemesterView(Number(e.target.value))}
              >
                <option value={5}>Semester 5 (AY 2024-25)</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 text-[10px] font-bold uppercase tracking-wider bg-slate-50/50">
                  <th className="py-3 pl-4">Subject Detail</th>
                  <th className="py-3">Faculty Taught</th>
                  <th className="py-3 text-center">Sem Capacity / Section</th>
                  <th className="py-3 text-center">Conducted Classes</th>
                  <th className="py-3 text-right pr-4">Scope</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-xs">
                <tr className="hover:bg-slate-50/50 transition">
                  <td className="py-3 pl-4">
                    <div className="font-bold text-slate-700">Database Management Systems</div>
                    <div className="text-[10px] text-slate-400 font-mono mt-0.5">CS501 • CORE (4 Credits)</div>
                  </td>
                  <td className="py-3 text-slate-500 font-medium">Prof. Rajesh Hegde</td>
                  <td className="py-3 text-center font-mono">Sec A (60 Capacity)</td>
                  <td className="py-3 text-center font-bold text-cyan-700 font-mono">40 hrs</td>
                  <td className="py-3 text-right pr-4">
                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-100 text-slate-600 font-bold uppercase tracking-wider">Historical Read</span>
                  </td>
                </tr>
                <tr className="hover:bg-slate-50/50 transition">
                  <td className="py-3 pl-4">
                    <div className="font-bold text-slate-700">Operating Systems</div>
                    <div className="text-[10px] text-slate-400 font-mono mt-0.5">CS502 • CORE (4 Credits)</div>
                  </td>
                  <td className="py-3 text-slate-500 font-medium font-semibold text-slate-600">Dr. Anand Kumar (HOD)</td>
                  <td className="py-3 text-center font-mono">Sec A (60 Capacity)</td>
                  <td className="py-3 text-center font-bold text-cyan-700 font-mono">45 hrs</td>
                  <td className="py-3 text-right pr-4">
                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-100 text-slate-600 font-bold uppercase tracking-wider">Historical Read</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* DETAILED ATTENDANCE MARKER PANEL */}
      {editingSessionId && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border-2 border-sky-400/80 animate-fade-in relative">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 mb-6">
            <div>
              <div className="text-xs font-semibold text-sky-600">Marking Attendance Sheet</div>
              <h3 className="text-lg font-bold text-slate-800">
                {(() => {
                  const s = allSessions.find(x => x.id === editingSessionId);
                  const ta = allTeachingAssignments.find(t => t.id === s?.assignment_id);
                  const offering = allSemesterOfferings.find(o => o.id === ta?.offering_id);
                  const ds = allDeptSubjects.find(item => item.id === offering?.dept_subject_id);
                  const sub = allSubjects.find(b => b.id === ds?.subject_id);
                  const sec = allSections.find(z => z.id === ta?.section_id);
                  return `${sub?.name} (${sub?.code}) • ${sec?.name || 'Sec'} (Date: ${s?.date})`;
                })()}
              </h3>
            </div>

            {/* Bulk Actions */}
            <div className="flex items-center gap-1.5 bg-slate-50 p-1.5 rounded-xl border border-slate-200 shrink-0">
              <span className="text-[10px] text-slate-500 px-1 font-semibold mr-1.5">BULK APPLY:</span>
              <button
                type="button"
                onClick={() => handleBulkMark('PRESENT')}
                className="text-[10px] bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold px-2.5 py-1.5 rounded"
              >
                All Present
              </button>
              <button
                type="button"
                onClick={() => handleBulkMark('ABSENT')}
                className="text-[10px] bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold px-2.5 py-1.5 rounded"
              >
                All Absent
              </button>
            </div>
          </div>

          {/* Student attendance roster list */}
          <div className="space-y-3">
            {(() => {
              const s = allSessions.find(x => x.id === editingSessionId);
              const ta = allTeachingAssignments.find(t => t.id === s?.assignment_id);
              if (!ta) return <p className="text-xs text-slate-400">Class mapping issues.</p>;

              const sectionStudents = allStudents.filter(st => st.section_id === ta.section_id);

              return sectionStudents.map((st, i) => {
                const u = allUsers.find(user => user.id === st.user_id);
                const val = draftAttendance[st.id] || { status: 'ABSENT', remarks: '' };

                return (
                  <div key={st.id} className="p-3 bg-slate-50/60 rounded-xl border border-slate-100 hover:border-slate-200 transition text-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <span className="text-slate-400 font-semibold font-mono w-4">{i + 1}.</span>
                      <div>
                        <div className="font-bold text-slate-800">{u?.name || 'Student'}</div>
                        <div className="text-[10px] text-slate-500 font-mono mt-0.5">USN: {st.usn} | Batch: {st.batch_year}</div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 select-none">
                      {/* Radios */}
                      <div className="flex items-center gap-1">
                        {(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'] as AttendanceStatus[]).map((stKey) => {
                          const isActive = val.status === stKey;
                          let activeClass = 'bg-slate-200 text-slate-700';
                          if (isActive) {
                            if (stKey === 'PRESENT') activeClass = 'bg-emerald-500 text-white font-bold';
                            if (stKey === 'ABSENT') activeClass = 'bg-rose-500 text-white font-bold';
                            if (stKey === 'LATE') activeClass = 'bg-yellow-500 text-slate-900 font-bold';
                            if (stKey === 'EXCUSED') activeClass = 'bg-amber-500 text-white font-bold';
                          }

                          return (
                            <button
                              key={stKey}
                              type="button"
                              onClick={() => handleSingleStatusChange(st.id, stKey)}
                              className={`px-2.5 py-1 text-[10px] rounded transition-all font-medium ${activeClass}`}
                            >
                              {stKey}
                            </button>
                          );
                        })}
                      </div>

                      {/* Remarks Field */}
                      <input
                        type="text"
                        placeholder="Remarks (e.g. sick, game)"
                        className="text-xs bg-white border border-slate-200 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-sky-500 w-36"
                        value={val.remarks}
                        onChange={(e) => handleSingleRemarkChange(st.id, e.target.value)}
                      />
                    </div>
                  </div>
                );
              });
            })()}
          </div>

          {/* Audit trail justification requirements - ONLY show for edits of existing logs */}
          {showAuditFields && (
            <div className="mt-6 p-4 rounded-xl bg-orange-50 border border-orange-200">
              <div className="flex items-center gap-2 text-orange-850 font-bold mb-1 text-xs">
                <AlertCircle className="h-4 w-4 text-orange-600" />
                Audit Trail Log Required
              </div>
              <p className="text-[11px] text-orange-700 mb-2">
                You are modifying attendance values that were already saved. Please enter a brief justification statement required for academic auditing records.
              </p>
              <input
                type="text"
                placeholder="Reason for change (e.g., student arrived late, medical certificate verified)"
                className="w-full text-xs bg-white border border-slate-300 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-amber-500"
                value={auditReason}
                onChange={(e) => setAuditReason(e.target.value)}
                required
              />
            </div>
          )}

          {/* Buttons */}
          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <button
              onClick={() => setEditingSessionId(null)}
              className="text-xs font-semibold text-slate-500 hover:text-slate-700 px-3 py-2 rounded-lg"
            >
              Cancel
            </button>
            <button
              onClick={handleSaveAttendance}
              className="text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 rounded-lg shadow-sm"
            >
              Save Class Attendance
            </button>
          </div>
        </div>
      )}

      {/* CREATE SESSION PREPOPULATION FORM MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-100 leading-normal">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-base font-bold text-slate-800 flex items-center gap-1.5">
                <CalendarIcon className="h-5 w-5 text-sky-600" />
                Create New Class Session
              </h3>
              <button 
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-slate-600 text-xl font-bold leading-none p-1"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleCreateSessionSubmit} className="space-y-4">
              {/* Teaching assignment selector */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Select Active Subject & Section</label>
                <select
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-sky-500 font-medium text-slate-700"
                  value={sessionForm.assignmentId}
                  onChange={(e) => setSessionForm(prev => ({ ...prev, assignmentId: e.target.value }))}
                  required
                >
                  <option value="" disabled>-- Pick Subject Assignment --</option>
                  {assignedClassesList.map((cls: any) => {
                    if (!cls) return null;
                    return (
                      <option key={cls.id} value={cls.id}>
                        {cls.subject.code} - {cls.subject.name} [{cls.section.name}]
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Date */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1 font-mono">Date (YYYY-MM-DD)</label>
                  <input
                    type="date"
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-sky-500 font-mon font-semibold"
                    value={sessionForm.date}
                    onChange={(e) => setSessionForm(prev => ({ ...prev, date: e.target.value }))}
                    required
                  />
                </div>

                {/* Duration */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Class Duration (Hours)</label>
                  <select
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-sky-500 font-semibold"
                    value={sessionForm.hours}
                    onChange={(e) => setSessionForm(prev => ({ ...prev, hours: Number(e.target.value) }))}
                    required
                  >
                    <option value={1}>1 Hour Class</option>
                    <option value={2}>2 Hours Class</option>
                    <option value={3}>3 Hours Class</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Start Time */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1 font-mono">Start Time</label>
                  <input
                    type="time"
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-sky-500 font-semibold"
                    value={sessionForm.startTime}
                    onChange={(e) => setSessionForm(prev => ({ ...prev, startTime: e.target.value }))}
                    required
                  />
                </div>

                {/* End Time */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1 font-mono">End Time</label>
                  <input
                    type="time"
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-sky-500 font-semibold"
                    value={sessionForm.endTime}
                    onChange={(e) => setSessionForm(prev => ({ ...prev, endTime: e.target.value }))}
                    required
                  />
                </div>
              </div>

              {/* Lesson Topic */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Lesson Topic covered (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Sublayer framing, Dijkstra algorithm"
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-700"
                  value={sessionForm.topic}
                  onChange={(e) => setSessionForm(prev => ({ ...prev, topic: e.target.value }))}
                />
              </div>

              <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl flex items-start gap-2.5 text-[11px] text-rose-800">
                <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                <p>
                  <b className="font-bold">Important Prep Note:</b> Upon clicking create, attendance records are pre-populated with standard <span className="font-bold">ABSENT</span> tags for all students. Then, the attendance roster will instantly open for marking.
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="font-semibold text-slate-500 hover:text-slate-700 px-3 py-2 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="font-semibold bg-sky-600 hover:bg-sky-700 text-white px-4 py-2.5 rounded-lg shadow-sm"
                >
                  Create & Pre-populate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
